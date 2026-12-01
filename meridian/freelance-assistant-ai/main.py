"""
Meridian AI / NLP microservice.

WHAT CHANGED AND WHY

1. /process-resume no longer accepts a caller-supplied file_path. It takes
   resume_id + user_id and looks the path up in the database, scoped to the
   owning user. The old signature was an unauthenticated arbitrary file read:
   anyone who could reach this port could hand it any path on the server and
   have the contents written into a resumes row.

2. Every request requires the X-Internal-Key shared secret, and the service
   binds to 127.0.0.1 by default. SRS 3.4 and 5.3 both require that this
   service is reachable only from the backend; it previously bound 0.0.0.0
   with allow_origins=["*"] and no authentication at all.

3. `except HTTPException: raise` now precedes the general handler. Without it,
   the deliberate 422 for a scanned image PDF was caught by
   `except Exception` — HTTPException subclasses Exception — and re-raised as
   a 500, so the user never saw the real message.

4. The failure handler rolls back before writing, and uses its own fresh
   connection. The old one reused a connection that might be in a failed
   transaction, so the status update silently failed too.

5. The file path is confined to the uploads directory, so a bad path already
   in the database cannot be used to read elsewhere on disk.
"""

import os
import json
import traceback
from pathlib import Path

from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from db import get_db_connection
from extractor import extract_text_from_pdf
from matcher import match_resume_to_jobs
from skill_extractor import extract_skills, extract_profile_links

load_dotenv()

INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "")
MAX_RESUME_CHARS = int(os.getenv("MAX_RESUME_CHARS", "50000"))

# Resumes live in Backend/uploads relative to the repository root. The AI
# service only ever reads from inside this folder.
UPLOADS_DIR = (Path(__file__).resolve().parent.parent / "Backend" / "uploads").resolve()

app = FastAPI(title="Meridian AI & NLP Microservice", version="1.1.0")

# SRS 3.4: this service talks to the Node backend server-to-server, so in
# normal operation no browser origin needs access. The old wildcard let any
# website on the internet call it from a user's browser.
_allowed = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed,
    allow_credentials=bool(_allowed),
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type", "X-Internal-Key"],
)


async def require_internal_key(x_internal_key: str = Header(default="")) -> None:
    """
    Shared-secret gate. The backend sends INTERNAL_API_KEY as X-Internal-Key.

    If the key is unset we refuse everything rather than defaulting to open:
    a misconfiguration should fail loudly, not silently disable the only
    authentication this service has.
    """
    if not INTERNAL_API_KEY:
        raise HTTPException(
            status_code=503,
            detail=(
                "INTERNAL_API_KEY is not configured on the AI service. "
                "Set it in freelance-assistant-ai/.env to match Backend/.env."
            ),
        )
    if x_internal_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing internal API key.")


class ProcessResumeRequest(BaseModel):
    resume_id: int = Field(..., gt=0)
    user_id: int = Field(..., gt=0)


def _safe_resume_path(raw_path: str) -> Path:
    """
    Confine reads to the uploads directory.

    Even though the path now comes from our own database rather than the
    caller, a bad row must not become a file-read primitive.
    """
    candidate = Path(raw_path).resolve()
    try:
        candidate.relative_to(UPLOADS_DIR)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Stored resume path is outside the uploads directory; refusing to read it.",
        )
    if not candidate.is_file():
        raise HTTPException(status_code=410, detail="The stored resume file is missing from disk.")
    return candidate


def _mark_failed(resume_id: int, note: str | None = None) -> None:
    """Record a processing failure on its own connection (REQ-4.9)."""
    conn = None
    try:
        conn = get_db_connection()
        with conn.cursor() as cur:
            if note:
                cur.execute(
                    "UPDATE resumes SET status = 'failed', raw_text = %s WHERE resume_id = %s;",
                    (note, resume_id),
                )
            else:
                cur.execute(
                    "UPDATE resumes SET status = 'failed' WHERE resume_id = %s;",
                    (resume_id,),
                )
        conn.commit()
    except Exception as db_err:  # noqa: BLE001 - last-resort logging
        print(f"Failed to set resume {resume_id} status to failed: {db_err}")
    finally:
        if conn:
            conn.close()


@app.get("/health")
def health_check():
    """Unauthenticated so the backend can check liveness cheaply."""
    return {
        "status": "healthy",
        "service": "Meridian AI Microservice",
        "port": int(os.getenv("PORT", "8000")),
        "internal_key_configured": bool(INTERNAL_API_KEY),
        "uploads_dir_exists": UPLOADS_DIR.is_dir(),
    }


@app.post("/process-resume", dependencies=[Depends(require_internal_key)])
def process_resume(request: ProcessResumeRequest):
    """
    Extract text and skills from a stored resume and update the database.

    The file path is resolved from the database using BOTH resume_id and
    user_id, so a resume can only ever be processed on behalf of its owner
    (SRS 5.3, BR-1).
    """
    conn = None
    try:
        # ── Step 1: resolve the file, scoped to its owner ───────────────
        conn = get_db_connection()
        with conn.cursor() as cur:
            cur.execute(
                "SELECT file_path, original_name FROM resumes "
                "WHERE resume_id = %s AND user_id = %s;",
                (request.resume_id, request.user_id),
            )
            row = cur.fetchone()

        if not row:
            # 404 rather than 403: do not confirm that another user's resume
            # exists.
            raise HTTPException(status_code=404, detail="Resume not found for this user.")

        file_path = _safe_resume_path(row["file_path"])
        original_name = row.get("original_name") or file_path.name

        # SRS 2.5: "Only PDF files are read for text. DOC and DOCX can be
        # uploaded but are not parsed."
        if file_path.suffix.lower() != ".pdf":
            _mark_failed(
                request.resume_id,
                "[Not a PDF - DOC/DOCX files are stored but not parsed for text]",
            )
            raise HTTPException(
                status_code=415,
                detail=(
                    f"'{original_name}' is not a PDF. DOC and DOCX files are stored but not "
                    "parsed for skills. Please upload a PDF resume."
                ),
            )

        # ── Step 2: extract text ────────────────────────────────────────
        raw_text = extract_text_from_pdf(str(file_path))

        if not raw_text.strip():
            _mark_failed(
                request.resume_id,
                "[Scanned image PDF - No text layer found]",
            )
            raise HTTPException(
                status_code=422,
                detail=(
                    "No selectable text found in the uploaded PDF. It appears to be a scanned "
                    "image or flattened screenshot. Please upload a PDF with selectable text."
                ),
            )

        # ── Step 3: skills and profile links ────────────────────────────
        # NFR-P5 caps the text fed to extraction. Applied here, before either
        # pass, so the regex pass is bounded too — previously only the spaCy
        # pass respected the limit, while the regex pass scanned the whole
        # document with 90+ patterns.
        capped_text = raw_text[:MAX_RESUME_CHARS]
        skills = extract_skills(capped_text)
        profile_links = extract_profile_links(capped_text)

        # ── Step 4: persist ─────────────────────────────────────────────
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE resumes
                   SET raw_text         = %s,
                       extracted_skills = %s,
                       status           = 'processed'
                 WHERE resume_id = %s AND user_id = %s
                RETURNING user_id;
                """,
                (raw_text, json.dumps(skills), request.resume_id, request.user_id),
            )
            result = cur.fetchone()

            # Only fill profile fields that are currently empty, so the service
            # never overwrites something the user typed themselves.
            if result and result.get("user_id"):
                cur.execute(
                    """
                    UPDATE users
                       SET phone         = COALESCE(phone, %s),
                           linkedin_url  = COALESCE(linkedin_url, %s),
                           github_url    = COALESCE(github_url, %s),
                           portfolio_url = COALESCE(portfolio_url, %s)
                     WHERE user_id = %s;
                    """,
                    (
                        profile_links.get("phone"),
                        profile_links.get("linkedin_url"),
                        profile_links.get("github_url"),
                        profile_links.get("portfolio_url"),
                        request.user_id,
                    ),
                )

        conn.commit()

        return {
            "success": True,
            "message": "Resume processed successfully",
            "resume_id": request.resume_id,
            "skills_count": len(skills),
            "extracted_skills": skills,
            "extracted_profile": profile_links,
            "text_length": len(raw_text),
            "text_truncated": len(raw_text) > MAX_RESUME_CHARS,
        }

    # CRITICAL: this must come before `except Exception`. HTTPException is a
    # subclass of Exception, so without this clause every deliberate 404/415/422
    # above was swallowed and re-raised as a 500 with the wrong message.
    except HTTPException:
        if conn:
            conn.rollback()
        raise

    except FileNotFoundError as e:
        if conn:
            conn.rollback()
        _mark_failed(request.resume_id)
        raise HTTPException(status_code=410, detail=str(e)) from e

    except Exception as e:
        # Roll back before touching the connection again: after an error the
        # transaction is aborted and any further statement on it fails too.
        if conn:
            try:
                conn.rollback()
            except Exception:  # noqa: BLE001
                pass
        traceback.print_exc()
        _mark_failed(request.resume_id)
        raise HTTPException(status_code=500, detail=f"Resume processing failed: {e}") from e

    finally:
        if conn:
            conn.close()


# ════════════════════════════════════════════════════════════════════════
#  Module 5 — Hybrid matching (SRS 4.6, REQ-6.1 to REQ-6.8)
# ════════════════════════════════════════════════════════════════════════


class MatchRequest(BaseModel):
    user_id: int = Field(..., gt=0)
    resume_id: int = Field(..., gt=0)
    # Omit to score every stored job; pass ids to score only those.
    job_ids: list[int] | None = None
    # Skip jobs that already have a score for this resume.
    only_unmatched: bool = True
    limit: int = Field(default=200, gt=0, le=1000)


def _load_resume(cur, resume_id: int, user_id: int) -> dict:
    """Fetch a resume, scoped to its owner (SRS 5.3, BR-1)."""
    cur.execute(
        "SELECT resume_id, original_name, COALESCE(raw_text,'') AS raw_text, "
        "       extracted_skills, manual_skills, status "
        "  FROM resumes WHERE resume_id = %s AND user_id = %s;",
        (resume_id, user_id),
    )
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Resume not found for this user.")
    return row


def _parse_skill_json(raw) -> list:
    if not raw:
        return []
    if isinstance(raw, list):
        return raw
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else []
    except (ValueError, TypeError):
        return []


@app.post("/match", dependencies=[Depends(require_internal_key)])
def match_jobs(request: MatchRequest):
    """
    Score the given resume against stored jobs and persist the results.

    REQ-6.6 upserts on (user_id, resume_id, job_id) — three columns — so
    re-running is safe and switching active resume never overwrites another
    resume's scores.
    """
    conn = None
    try:
        conn = get_db_connection()

        with conn.cursor() as cur:
            resume = _load_resume(cur, request.resume_id, request.user_id)

            if resume["status"] != "processed":
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Resume '{resume['original_name']}' has not been parsed yet "
                        f"(status: {resume['status']}). Matching needs its extracted text."
                    ),
                )

            resume_skills = _parse_skill_json(resume["extracted_skills"]) + _parse_skill_json(
                resume["manual_skills"]
            )

            # ── Pick the jobs to score ──────────────────────────────────
            if request.job_ids:
                cur.execute(
                    "SELECT job_id, title, COALESCE(company,'') AS company, "
                    "       COALESCE(description,'') AS description "
                    "  FROM jobs WHERE job_id = ANY(%s);",
                    (request.job_ids,),
                )
            elif request.only_unmatched:
                cur.execute(
                    "SELECT j.job_id, j.title, COALESCE(j.company,'') AS company, "
                    "       COALESCE(j.description,'') AS description "
                    "  FROM jobs j "
                    "  LEFT JOIN job_matches m ON m.job_id = j.job_id "
                    "       AND m.user_id = %s AND m.resume_id = %s "
                    " WHERE m.match_id IS NULL "
                    " ORDER BY j.fetched_at DESC LIMIT %s;",
                    (request.user_id, request.resume_id, request.limit),
                )
            else:
                cur.execute(
                    "SELECT job_id, title, COALESCE(company,'') AS company, "
                    "       COALESCE(description,'') AS description "
                    "  FROM jobs ORDER BY fetched_at DESC LIMIT %s;",
                    (request.limit,),
                )

            jobs = [dict(r) for r in cur.fetchall()]

        if not jobs:
            return {
                "success": True,
                "message": "No jobs to score. Sync jobs first.",
                "matched": 0,
                "results": [],
            }

        results = match_resume_to_jobs(
            resume_text=resume["raw_text"],
            resume_skills=resume_skills,
            jobs=jobs,
        )

        # ── Persist (REQ-6.6) ───────────────────────────────────────────
        with conn.cursor() as cur:
            for r in results:
                cur.execute(
                    """
                    INSERT INTO job_matches
                        (user_id, resume_id, job_id, match_score, skill_overlap,
                         tfidf_score, matched_skills, missing_skills, matched_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW())
                    ON CONFLICT (user_id, resume_id, job_id) DO UPDATE SET
                        match_score    = EXCLUDED.match_score,
                        skill_overlap  = EXCLUDED.skill_overlap,
                        tfidf_score    = EXCLUDED.tfidf_score,
                        matched_skills = EXCLUDED.matched_skills,
                        missing_skills = EXCLUDED.missing_skills,
                        matched_at     = NOW();
                    """,
                    (
                        request.user_id,
                        request.resume_id,
                        r["job_id"],
                        r["match_score"],
                        r["skill_overlap"],
                        r["tfidf_score"],
                        json.dumps(r["matched_skills"]),
                        json.dumps(r["missing_skills"]),
                    ),
                )

            # REQ-6.8: notify when bulk matching finishes with strong results.
            strong = [r for r in results if r["match_score"] >= 80]
            if strong:
                cur.execute(
                    """
                    INSERT INTO notifications (user_id, type, title, message, link)
                    VALUES (%s, 'match', %s, %s, '/jobs');
                    """,
                    (
                        request.user_id,
                        f"{len(strong)} strong job match{'es' if len(strong) != 1 else ''} found",
                        f"Scoring finished for '{resume['original_name']}'. "
                        f"{len(strong)} job{'s' if len(strong) != 1 else ''} scored 80% or above.",
                    ),
                )

        conn.commit()

        scores = [r["match_score"] for r in results]
        return {
            "success": True,
            "message": f"Scored {len(results)} job(s).",
            "matched": len(results),
            "resume_id": request.resume_id,
            "formula": "0.70 * skill_overlap + 0.30 * tfidf_cosine",
            "average_score": round(sum(scores) / len(scores), 2) if scores else 0,
            "top_matches": len([s for s in scores if s >= 60]),
            "results": results[:50],
        }

    # Must precede `except Exception`: HTTPException subclasses it, so without
    # this a deliberate 404 or 409 would be re-raised as a 500.
    except HTTPException:
        if conn:
            conn.rollback()
        raise

    except Exception as e:
        if conn:
            try:
                conn.rollback()
            except Exception:  # noqa: BLE001
                pass
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Matching failed: {e}") from e

    finally:
        if conn:
            conn.close()


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))

    if host == "0.0.0.0":  # noqa: S104 - warning, not a bind
        print(
            "\n  WARNING: HOST=0.0.0.0 exposes this service on every network "
            "interface.\n  SRS 3.4 requires it to be reachable only from the "
            "backend. Use 127.0.0.1.\n"
        )

    if not INTERNAL_API_KEY:
        print(
            "\n  WARNING: INTERNAL_API_KEY is not set. Every /process-resume "
            "request will be\n  rejected with 503. Set it in "
            "freelance-assistant-ai/.env, matching Backend/.env.\n"
        )

    print(f"  Uploads directory: {UPLOADS_DIR}")
    print(f"  Resume text cap:   {MAX_RESUME_CHARS} characters (NFR-P5)")

    uvicorn.run("main:app", host=host, port=port, reload=True)
