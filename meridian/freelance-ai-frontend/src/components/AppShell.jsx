import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  Layers,
  Mail,
  MessageSquare,
  Sparkles,
  BarChart2,
  Bell,
  User,
  LogOut,
  Bot,
  Lock,
} from 'lucide-react';

/**
 * Shared application chrome: sidebar, user card, top bar.
 *
 * WHY THIS EXISTS
 *
 * Dashboard.jsx and Resume.jsx each contained their own copy of this sidebar —
 * about 250 lines of identical inline styles duplicated across both files, with
 * the nav array repeated verbatim. Every new page (Jobs, Matches, Application
 * Studio, and six more to come) would have meant another copy. Extracting it
 * now is what makes Module 4 onward cheap instead of painful.
 *
 * The Aurora Obsidian look is unchanged: same CSS variables, same glass panels,
 * same gradient logo.
 *
 * NAV HONESTY
 *
 * Unbuilt sections are rendered as locked, not as links. Previously 9 of the 10
 * sidebar entries pointed at '/dashboard', so clicking "Auto-Apply" silently
 * reloaded the dashboard — which reads as a broken app rather than an
 * unfinished one. A padlock and a tooltip tell the truth.
 */

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', ready: true },
  { icon: FileText, label: 'Resume', path: '/resume', ready: true },
  { icon: Briefcase, label: 'Jobs & Matches', path: '/jobs', ready: true },
  { icon: Layers, label: 'Application Studio', path: '/studio', ready: false, module: 'Module 6' },
  { icon: Mail, label: 'Communication Hub', path: '/inbox', ready: false, module: 'Module 7' },
  { icon: MessageSquare, label: 'WhatsApp', path: '/whatsapp', ready: false, module: 'Module 8' },
  { icon: Sparkles, label: 'Auto-Apply', path: '/auto-apply', ready: false, module: 'Module 9' },
  { icon: BarChart2, label: 'Analytics', path: '/analytics', ready: false, module: 'Module 10' },
  { icon: Bell, label: 'Notifications', path: '/notifications', ready: false, module: 'Module 10' },
  { icon: User, label: 'Profile', path: '/profile', ready: true },
];

const AppShell = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // No hardcoded fallback name. The old code used
  //   user?.full_name || 'Abdul Wajid'
  // in both pages, so any logged-in user with a loading profile saw the
  // developer's own name. An initial-less placeholder is honest.
  const displayName = user?.full_name || '';
  const displayEmail = user?.email || '';
  const initial = displayName ? displayName.trim().charAt(0).toUpperCase() : '?';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        position: 'relative',
      }}
    >
      {/* Ambient background glow */}
      <div
        className="ambient-glow"
        style={{
          top: '40px',
          left: '260px',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%)',
        }}
      />

      {/* ── Sidebar ───────────────────────────────────────────── */}
      <aside
        style={{
          width: '270px',
          flexShrink: 0,
          borderRight: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-secondary)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '26px 18px',
          position: 'relative',
          zIndex: 20,
        }}
      >
        <div>
          {/* Logo */}
          <div
            onClick={() => navigate('/dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '0 10px 32px 10px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: '20px',
                boxShadow: '0 8px 20px var(--accent-glow)',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              M
            </div>
            <div>
              <div
                style={{
                  fontWeight: 900,
                  fontSize: '17px',
                  letterSpacing: '2px',
                  background: 'var(--accent-gradient)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                MERIDIAN
              </div>
              <div
                style={{
                  fontSize: '10.5px',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                  letterSpacing: '0.8px',
                }}
              >
                CAREER OS
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;

              return (
                <button
                  key={item.label}
                  onClick={() => item.ready && navigate(item.path)}
                  disabled={!item.ready}
                  title={item.ready ? item.label : `${item.label} — not built yet (${item.module})`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: '100%',
                    padding: '11px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    textAlign: 'left',
                    fontSize: '13.5px',
                    fontFamily: 'inherit',
                    fontWeight: active ? 700 : 500,
                    cursor: item.ready ? 'pointer' : 'not-allowed',
                    backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
                    color: active
                      ? 'var(--text-primary)'
                      : item.ready
                      ? 'var(--text-secondary)'
                      : 'var(--text-muted)',
                    opacity: item.ready ? 1 : 0.45,
                    transition: 'all 0.18s ease',
                  }}
                >
                  <Icon size={17} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {!item.ready && <Lock size={12} />}
                </button>
              );
            })}
          </nav>

          {/* Junni assistant — honest about not being built yet */}
          <div
            style={{
              marginTop: '26px',
              padding: '16px',
              borderRadius: '14px',
              border: '1px dashed var(--border-color)',
              backgroundColor: 'var(--bg-input)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '8px' }}>
              <Bot size={16} style={{ color: 'var(--accent-primary)' }} />
              <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Junni AI
              </span>
            </div>
            <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Your conversational assistant arrives in Module 9, once there are jobs and matches for
              it to reason about.
            </p>
          </div>
        </div>

        {/* User card */}
        <div style={{ paddingTop: '18px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '11px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                flexShrink: 0,
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '14px',
              }}
            >
              {initial}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {displayName || 'Loading…'}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {displayEmail}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="btn-secondary"
              style={{ flex: 1, padding: '9px', fontSize: '12.5px' }}
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ──────────────────────────────────────── */}
      <main style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: 10 }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '20px',
            padding: '30px 38px 22px 38px',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div>
            <h1
              className="gradient-text"
              style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.02em' }}
            >
              {title}
            </h1>
            {subtitle && (
              <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>{actions}</div>}
        </header>

        <div style={{ padding: '28px 38px 48px 38px' }}>{children}</div>
      </main>
    </div>
  );
};

export default AppShell;
export { NAV_ITEMS };
