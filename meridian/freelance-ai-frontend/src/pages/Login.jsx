import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Mail, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  TrendingUp, 
  Bot,
  Zap
} from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Invalid email or password. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      backgroundColor: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background Ambient Glows */}
      <div className="ambient-glow" style={{
        top: '-150px',
        left: '-100px',
        width: '600px',
        height: '600px',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(6, 182, 212, 0.05) 60%, transparent 80%)',
      }} />
      <div className="ambient-glow" style={{
        bottom: '-120px',
        right: '10%',
        width: '500px',
        height: '500px',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, transparent 70%)',
      }} />

      {/* Top Floating Theme Toggle */}
      <div style={{ position: 'absolute', top: '28px', right: '36px', zIndex: 20 }}>
        <ThemeToggle />
      </div>

      {/* Left Branding / Value Proposition Hero */}
      <div style={{
        flex: 1.1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '60px 80px',
        position: 'relative',
        zIndex: 10,
        maxWidth: '720px',
      }}>
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '44px' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '16px',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 28px var(--accent-glow)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
          }}>
            <span style={{ fontSize: '26px', fontWeight: '900', color: '#FFFFFF', letterSpacing: '-1.5px' }}>M</span>
          </div>
          <div>
            <div style={{
              fontSize: '20px',
              fontWeight: '800',
              letterSpacing: '2.5px',
              background: 'var(--accent-gradient)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              MERIDIAN
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '1px' }}>
              AUTONOMOUS CAREER SUITE
            </div>
          </div>
        </div>

        {/* Live Badge */}
        <div style={{ marginBottom: '22px' }}>
          <span className="pill-badge pill-accent" style={{ padding: '6px 14px' }}>
            <span className="pulse-dot" />
            <span>AI-Driven Pipeline · 2026 Edition</span>
          </span>
        </div>

        {/* Main Heading */}
        <h1 className="gradient-text" style={{
          fontSize: '48px',
          fontWeight: '800',
          lineHeight: '1.18',
          marginBottom: '20px',
          letterSpacing: '-0.03em',
        }}>
          Your freelance career search, in one unified workflow.
        </h1>

        <p style={{
          fontSize: '17px',
          color: 'var(--text-secondary)',
          lineHeight: '1.65',
          marginBottom: '36px',
          maxWidth: '560px',
        }}>
          Upload your resume once. Meridian ingests live market leads, computes hybrid skill-matching scores, and generates targeted proposals on demand.
        </p>

        {/* Feature Highlights with Modern Icons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '48px' }}>
          {[
            { label: 'PyMuPDF Parser', icon: Sparkles },
            { label: '70/30 Hybrid Match', icon: TrendingUp },
            { label: 'Gmail OAuth Hub', icon: Zap },
            { label: 'Playwright Engine', icon: Bot }
          ].map(({ label, icon: Icon }) => (
            <div key={label} style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '9999px',
              fontSize: '13px',
              fontWeight: '600',
              backgroundColor: 'var(--bg-input)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            }}>
              <Icon size={14} color="var(--accent-primary)" />
              <span>{label}</span>
            </div>
          ))}
        </div>

        {/* Live Social Proof / Metric Card */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          padding: '16px 22px',
          borderRadius: '14px',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          maxWidth: '460px',
        }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            backgroundColor: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <ShieldCheck size={22} color="var(--success)" />
          </div>
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
              Enterprise Grade Security
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              AES-256-GCM tokens · JWT Auth · SQL injection immune
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Card */}
      <div style={{
        flex: 0.9,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 60px',
        position: 'relative',
        zIndex: 10,
      }}>
        <div className="glass-panel" style={{
          width: '100%',
          maxWidth: '440px',
          padding: '44px 38px',
          position: 'relative',
        }}>
          {/* Subtle Top Glow Border Line */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: '20%',
            right: '20%',
            height: '2px',
            background: 'var(--accent-gradient)',
            borderRadius: '2px',
          }} />

          <div style={{ marginBottom: '32px' }}>
            <h2 style={{
              fontSize: '26px',
              fontWeight: '800',
              marginBottom: '8px',
              color: 'var(--text-primary)',
              letterSpacing: '-0.02em',
            }}>
              Welcome back
            </h2>
            <p style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
            }}>
              Enter your credentials to enter your Meridian workspace.
            </p>
          </div>

          {error && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger)',
              fontSize: '13px',
              marginBottom: '24px',
              border: '1px solid var(--danger-border)',
            }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-secondary)',
                marginBottom: '8px',
              }}>
                Email address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  style={{
                    width: '100%',
                    padding: '13px 14px 13px 40px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--border-focus)';
                    e.target.style.boxShadow = '0 0 0 3px var(--accent-glow)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'var(--border-color)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--text-secondary)',
                }}>
                  Password
                </label>
                <Link to="/forgot-password" style={{ fontSize: '12px', color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: '600' }}>
                  Forgot?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  style={{
                    width: '100%',
                    padding: '13px 14px 13px 40px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--border-focus)';
                    e.target.style.boxShadow = '0 0 0 3px var(--accent-glow)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'var(--border-color)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: '14.5px',
                marginTop: '10px',
              }}
            >
              {submitting ? 'Authenticating...' : (
                <>
                  <span>Sign in to Meridian</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div style={{
            marginTop: '32px',
            textAlign: 'center',
            fontSize: '13.5px',
            color: 'var(--text-secondary)',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '20px',
          }}>
            New to Meridian?{' '}
            <Link to="/register" style={{
              color: 'var(--accent-primary)',
              textDecoration: 'none',
              fontWeight: '700',
              marginLeft: '4px',
            }}>
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
