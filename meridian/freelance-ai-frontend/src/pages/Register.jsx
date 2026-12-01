import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';
import { 
  Sparkles, 
  ArrowRight, 
  User, 
  Mail, 
  Lock, 
  AlertCircle, 
  CheckCircle2, 
  Check, 
  ShieldCheck,
  KeyRound,
  RotateCw
} from 'lucide-react';

const Register = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  
  // Step 1: 'FORM' | Step 2: 'OTP'
  const [step, setStep] = useState('FORM');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { requestSignupOtp, verifySignupOtp } = useAuth();
  const navigate = useNavigate();

  // Countdown timer for resend
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Send OTP to Email
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await requestSignupOtp(fullName, email, password);
      setSuccessMsg(res.message || `Verification code sent to ${email}`);
      setStep('OTP');
      setResendCooldown(60); // 60s cooldown
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Failed to send verification code. Please check your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Verify OTP & Activate Account
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (otp.trim().length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setSubmitting(true);

    try {
      await verifySignupOtp(email, otp);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Invalid or expired code. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setSubmitting(true);

    try {
      const res = await requestSignupOtp(fullName, email, password);
      setSuccessMsg(res.message || 'New code sent to your email.');
      setResendCooldown(60);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend code. Try again later.');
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
        top: '-140px',
        left: '-80px',
        width: '580px',
        height: '580px',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(6, 182, 212, 0.05) 60%, transparent 80%)',
      }} />
      <div className="ambient-glow" style={{
        bottom: '-120px',
        right: '8%',
        width: '520px',
        height: '520px',
        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, transparent 70%)',
      }} />

      {/* Top Floating Theme Toggle */}
      <div style={{ position: 'absolute', top: '28px', right: '36px', zIndex: 20 }}>
        <ThemeToggle />
      </div>

      {/* Left Branding / Features Section */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '40px' }}>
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
            <span>Two-Step Verified Authentication</span>
          </span>
        </div>

        {/* Main Heading */}
        <h1 className="gradient-text" style={{
          fontSize: '46px',
          fontWeight: '800',
          lineHeight: '1.2',
          marginBottom: '20px',
          letterSpacing: '-0.03em',
        }}>
          Transform your freelance pipeline into a structured engine.
        </h1>

        <p style={{
          fontSize: '17px',
          color: 'var(--text-secondary)',
          lineHeight: '1.65',
          marginBottom: '38px',
          maxWidth: '560px',
        }}>
          Create your account today. We verify every registration through one-time email OTPs to protect against spam and secure your career data.
        </p>

        {/* Value Propositions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
          {[
            { title: 'Verified Email Identity', desc: 'Secure 6-digit OTP ensures only authenticated developers enter.' },
            { title: '70% Skill + 30% Lexical Precision', desc: 'Know exactly which missing keywords to add to maximize interview callbacks.' },
            { title: 'Centralized Career Inbox', desc: 'Automatically classify offers, interviews, and rejections in one dashboard.' },
          ].map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: 'var(--success-bg)',
                border: '1px solid var(--success-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}>
                <Check size={14} color="var(--success)" />
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>{item.title}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{item.desc}</div>
              </div>
            </div>
          ))}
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
          maxWidth: '460px',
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
              marginBottom: '20px',
              border: '1px solid var(--danger-border)',
            }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success)',
              fontSize: '13px',
              marginBottom: '20px',
              border: '1px solid var(--success-border)',
            }}>
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* STEP 1: Registration Form */}
          {step === 'FORM' && (
            <>
              <div style={{ marginBottom: '28px' }}>
                <h2 style={{
                  fontSize: '26px',
                  fontWeight: '800',
                  marginBottom: '8px',
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                }}>
                  Create your account
                </h2>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                  We will send a 6-digit confirmation code to your email.
                </p>
              </div>

              <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Full name
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Abdul Wajid"
                      style={{
                        width: '100%',
                        padding: '13px 14px 13px 40px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>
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
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Choose password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      style={{
                        width: '100%',
                        padding: '13px 14px 13px 40px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                  style={{ width: '100%', padding: '14px', fontSize: '14.5px', marginTop: '6px' }}
                >
                  {submitting ? 'Sending Code...' : (
                    <>
                      <span>Send Verification Code</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 2: OTP Verification Screen */}
          {step === 'OTP' && (
            <>
              <div style={{ marginBottom: '26px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(99, 102, 241, 0.12)',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                  marginBottom: '16px',
                }}>
                  <KeyRound size={22} />
                </div>
                <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '6px', color: 'var(--text-primary)' }}>
                  Enter verification code
                </h2>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  We sent a 6-digit code to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    6-Digit Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123456"
                    style={{
                      width: '100%',
                      padding: '16px',
                      borderRadius: '12px',
                      border: '2px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--accent-primary)',
                      fontSize: '26px',
                      fontWeight: '800',
                      letterSpacing: '8px',
                      textAlign: 'center',
                      outline: 'none',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                  style={{ width: '100%', padding: '14px', fontSize: '14.5px' }}
                >
                  {submitting ? 'Verifying Code...' : 'Verify & Activate Account'}
                </button>
              </form>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '22px', fontSize: '13px' }}>
                <button
                  onClick={() => setStep('FORM')}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Change email
                </button>

                <button
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || submitting}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: resendCooldown > 0 ? 'var(--text-muted)' : 'var(--accent-primary)',
                    cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <RotateCw size={13} />
                  <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}</span>
                </button>
              </div>
            </>
          )}

          <div style={{
            marginTop: '30px',
            textAlign: 'center',
            fontSize: '13.5px',
            color: 'var(--text-secondary)',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '20px',
          }}>
            Already have an account?{' '}
            <Link to="/login" style={{
              color: 'var(--accent-primary)',
              textDecoration: 'none',
              fontWeight: '700',
              marginLeft: '4px',
            }}>
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
