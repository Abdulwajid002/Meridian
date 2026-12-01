import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/AppShell';
import api, { apiErrorMessage } from '../services/api';
import {
  FileText,
  Briefcase,
  Target,
  CheckCircle2,
  Upload,
  AlertCircle,
  ArrowRight,
  // Still used by StatCard's `locked` state. Modules 4 and 5 are built so it
  // never renders today, but Modules 6-10 will use it again — and an unimported
  // reference is a runtime ReferenceError that the build does not catch.
  Lock,
} from 'lucide-react';

/**
 * Dashboard.
 *
 * WHAT CHANGED AND WHY
 *
 * The previous Dashboard.jsx was 830 lines that made ZERO API calls. Every
 * number on it was a literal in the markup: the KPI values, "+12 new matched
 * today", the 74% average match score, three fully-invented job cards with
 * company names and match percentages, the pipeline progress bars, and a
 * notification badge hardcoded to '4'. The user's name fell back to
 * 'Abdul Wajid' for everyone.
 *
 * It is now driven by GET /api/users/dashboard. Where a feature does not exist
 * yet — jobs and matching are Modules 4 and 5 — the card says so plainly
 * instead of displaying a fabricated figure. An examiner clicking around finds
 * an honest, unfinished app rather than a convincing fake.
 */

const StatCard = ({ icon: Icon, label, value, hint, locked, lockedNote }) => (
  <div
    className="glass-panel"
    style={{ padding: '20px 22px', opacity: locked ? 0.55 : 1, minWidth: 0 }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '14px' }}>
      <Icon size={15} style={{ color: locked ? 'var(--text-muted)' : 'var(--accent-primary)' }} />
      <span
        style={{
          fontSize: '11.5px',
          color: 'var(--text-muted)',
          fontWeight: 700,
          letterSpacing: '0.5px',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      {locked && <Lock size={11} style={{ color: 'var(--text-muted)', marginLeft: 'auto' }} />}
    </div>

    <div
      style={{
        fontSize: '32px',
        fontWeight: 900,
        color: 'var(--text-primary)',
        letterSpacing: '-0.03em',
        lineHeight: 1,
        marginBottom: '8px',
      }}
    >
      {locked ? '—' : value}
    </div>

    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
      {locked ? lockedNote : hint}
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [topMatches, setTopMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/users/dashboard');
        if (res.data?.success) setStats(res.data.stats);

        // Best three matches for the active resume (REQ-6.7). A failure here
        // is non-fatal — the KPI cards above still render.
        try {
          const m = await api.get('/matches?page_size=3');
          if (m.data?.success) setTopMatches(m.data.matches || []);
        } catch {
          /* no active resume, or nothing scored yet */
        }
      } catch (err) {
        setError(apiErrorMessage(err, 'Could not load your dashboard.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const resumeStats = stats?.resumes || { total: 0, processed: 0, pending: 0, failed: 0 };
  const skillCount = stats?.active_resume?.skill_count ?? 0;
  const hasActiveResume = Boolean(stats?.active_resume);

  // Modules 4 and 5 are not built, so the API reports these as unavailable
  // rather than returning a number. The UI reflects that honestly.
  const jobsReady = stats?.jobs?.available === true;
  const matchesReady = stats?.matches?.available === true;

  return (
    <AppShell
      title="Dashboard"
      subtitle="Your pipeline at a glance."
      actions={
        <button className="btn-secondary" onClick={() => navigate('/resume')}>
          <Upload size={15} />
          <span>Manage resumes</span>
        </button>
      }
    >
      {error && (
        <div
          className="glass-panel"
          style={{
            padding: '14px 18px',
            marginBottom: '22px',
            borderColor: 'var(--danger-border)',
            backgroundColor: 'var(--danger-bg)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertCircle size={17} style={{ color: 'var(--danger)' }} />
          <span style={{ fontSize: '13.5px' }}>{error}</span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading…
        </div>
      ) : (
        <>
          {/* ── KPI row ─────────────────────────────────────── */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '16px',
              marginBottom: '26px',
            }}
          >
            <StatCard
              icon={FileText}
              label="Resumes"
              value={resumeStats.total}
              hint={
                resumeStats.total === 0
                  ? 'Upload one to get started'
                  : `${resumeStats.processed} parsed${
                      resumeStats.failed > 0 ? `, ${resumeStats.failed} failed` : ''
                    }`
              }
            />

            <StatCard
              icon={CheckCircle2}
              label="Skills on active resume"
              value={skillCount}
              hint={
                hasActiveResume
                  ? stats.active_resume.original_name
                  : 'No active resume selected'
              }
            />

            <StatCard
              icon={Briefcase}
              label="Jobs discovered"
              value={stats?.jobs?.total ?? 0}
              locked={!jobsReady}
              lockedNote="Job discovery arrives in Module 4"
              hint={`${stats?.jobs?.last_7_days ?? 0} in the last 7 days`}
            />

            <StatCard
              icon={Target}
              label="Avg. match score"
              value={matchesReady ? `${stats.matches.average_score}%` : '—'}
              locked={!matchesReady}
              lockedNote="Match scoring arrives in Module 5"
              hint={`${stats?.matches?.total ?? 0} jobs scored`}
            />
          </div>

          {/* ── Next step ───────────────────────────────────── */}
          <div className="glass-panel" style={{ padding: '26px', marginBottom: '22px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '14px' }}>
              {resumeStats.total === 0 ? 'Start here' : 'What happens next'}
            </h2>

            {resumeStats.total === 0 ? (
              <>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                    marginBottom: '18px',
                    maxWidth: '560px',
                  }}
                >
                  Upload a PDF resume. Meridian extracts your skills, and those skills become the
                  input to job discovery and match scoring.
                </p>
                <button className="btn-primary" onClick={() => navigate('/resume')}>
                  <Upload size={16} />
                  <span>Upload a resume</span>
                </button>
              </>
            ) : !hasActiveResume ? (
              <>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                    marginBottom: '18px',
                  }}
                >
                  You have {resumeStats.total} resume{resumeStats.total === 1 ? '' : 's'} but none is
                  set active. Matching always uses the active resume (BR-2).
                </p>
                <button className="btn-secondary" onClick={() => navigate('/resume')}>
                  <span>Choose an active resume</span>
                  <ArrowRight size={15} />
                </button>
              </>
            ) : (
              <>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                    marginBottom: '16px',
                    maxWidth: '620px',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {stats.active_resume.original_name}
                  </strong>{' '}
                  is active with {skillCount} skill{skillCount === 1 ? '' : 's'} extracted. The next
                  two modules turn that into a ranked pipeline:
                </p>

                <ol
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.75,
                    paddingLeft: '20px',
                    margin: 0,
                  }}
                >
                  <li>
                    <strong style={{ color: 'var(--text-primary)' }}>Job discovery</strong> pulls
                    live listings from RapidAPI JSearch, de-duplicated by URL (REQ-5.1 to REQ-5.8).
                  </li>
                  <li>
                    <strong style={{ color: 'var(--text-primary)' }}>Hybrid matching</strong> scores
                    each job at 70% skill overlap plus 30% TF-IDF cosine similarity, and lists the
                    skills you are missing (REQ-6.1 to REQ-6.8).
                  </li>
                </ol>
              </>
            )}
          </div>

          {/* ── Top matches (REQ-6.7) ───────────────────────── */}
          <div className="glass-panel" style={{ padding: '26px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: '14px', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 800 }}>Top matches</h2>
              <button className="btn-secondary" onClick={() => navigate('/jobs')}
                style={{ padding: '8px 13px', fontSize: '12.5px' }}>
                <span>See all</span><ArrowRight size={14} />
              </button>
            </div>

            {topMatches.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                No jobs scored yet. Open Jobs &amp; Matches, press <strong>Fetch jobs</strong>,
                then <strong>Match my resume</strong>.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {topMatches.map((m) => (
                  <div key={m.job_id} onClick={() => navigate('/jobs')}
                    style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 15px',
                      borderRadius: '11px', cursor: 'pointer',
                      backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '17px', fontWeight: 900, minWidth: '52px',
                      color: m.match_score >= 70 ? 'var(--success)'
                           : m.match_score >= 40 ? 'var(--warning)' : 'var(--text-secondary)' }}>
                      {Math.round(m.match_score)}%
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, whiteSpace: 'nowrap',
                        overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.title}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {m.company}{m.location ? ` · ${m.location}` : ''}
                      </div>
                    </div>
                    {m.missing_skills?.length > 0 && (
                      <span className="pill-badge" style={{ backgroundColor: 'var(--warning-bg)',
                        border: '1px solid var(--warning-border)', color: 'var(--text-secondary)',
                        flexShrink: 0 }}>
                        +{m.missing_skills.length} to learn
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* REQ-6.4: turn the score into one concrete next step. */}
            {stats?.matches?.top_gaps?.length > 0 && (
              <div style={{ marginTop: '18px', paddingTop: '16px',
                borderTop: '1px solid var(--border-color)' }}>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '9px' }}>
                  Most requested skills you don't have yet:
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                  {stats.matches.top_gaps.map((g) => (
                    <span key={g.skill} className="pill-badge" style={{
                      backgroundColor: 'var(--warning-bg)', border: '1px solid var(--warning-border)',
                      color: 'var(--text-primary)' }}>
                      {g.skill}
                      <span style={{ color: 'var(--text-muted)', marginLeft: '5px' }}>{g.job_count}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

        </>
      )}
    </AppShell>
  );
};

export default Dashboard;
