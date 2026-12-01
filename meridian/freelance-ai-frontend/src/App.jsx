import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Resume from './pages/Resume';
import Profile from './pages/Profile';
import Jobs from './pages/Jobs';

/**
 * WHAT CHANGED AND WHY
 *
 * 1. Added an ErrorBoundary. A render error anywhere previously blanked the
 *    whole page with nothing but a console message.
 *
 * 2. Added the /profile route. SRS 4.3 "Manage Profile" is a documented
 *    feature whose backend already existed, but it had no page.
 *
 * 3. The catch-all no longer sends unknown paths to /dashboard. Redirecting
 *    every typo to the dashboard hides real routing mistakes; a 404 does not.
 */

const NotFound = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      gap: '14px',
      backgroundColor: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      padding: '24px',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: '46px', fontWeight: 900, letterSpacing: '-0.03em' }}>404</div>
    <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
      That page does not exist in Meridian.
    </p>
    <a href="/dashboard" className="btn-primary" style={{ textDecoration: 'none' }}>
      Back to dashboard
    </a>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Protected */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/resume"
                element={
                  <ProtectedRoute>
                    <Resume />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/jobs"
                element={
                  <ProtectedRoute>
                    <Jobs />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
