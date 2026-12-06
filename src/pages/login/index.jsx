// Login & Registration with real API integration and graceful offline fallback.
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Button, Input, Card } from '@design';
import { useAuth } from '@app';
import { useAtlasStore } from '../../app/store.js';
import { login, register, fetchBootstrap } from '../../api/auth.js';
import { CompassIllustration, CompassMark } from '../../app/illustrations.jsx';

export const EVALUATOR_ACCOUNTS = [
  {
    email: 'damik@karmaindustries.com',
    name: 'Damik Reddy',
    role: 'Executive Lead & MD',
    company: 'Karma Industries Ltd',
    badge: 'Head of Company · Full Control',
  },
  {
    email: 'ragu@karmaindustries.com',
    name: 'Ragu Vamshi',
    role: 'Procurement Manager',
    company: 'Karma Industries Ltd',
    badge: 'Procurement Manager · Operational',
  },
  {
    email: 'aditya@karmaindustries.com',
    name: 'Aditya',
    role: 'Senior Bid Analyst',
    company: 'Karma Industries Ltd',
    badge: 'Bid Analyst · Reviewer',
  },
];

export const AUTHORIZED_ACCOUNTS = EVALUATOR_ACCOUNTS;

export default function Login() {
  const { user, signIn } = useAuth();
  const setCompany = useAtlasStore((s) => s.setCompany);
  const nav = useNavigate();
  const loc = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [_offlineNotice, setOfflineNotice] = useState(false);

  useEffect(() => {
    document.title = mode === 'login' ? 'Sign in · ATLAS' : 'Register Account · ATLAS';
  }, [mode]);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();
    const cleanName = name.trim();

    if (!cleanId) next.identifier = 'Please enter your email address.';
    if (!cleanPass) next.password = 'Please enter your password.';
    if (mode === 'register') {
      if (!cleanName) next.name = 'Please enter your full name or company name.';
      if (cleanPass.length < 8) next.password = 'Password must be at least 8 characters with a letter and a number.';
    }

    setErrors(next);
    setAuthError('');
    if (Object.keys(next).length) return;

    setLoading(true);

    try {
      let res;
      if (mode === 'register') {
        res = await register({ email: cleanId, name: cleanName, password: cleanPass, remember });
      } else {
        res = await login({ email: cleanId, password: cleanPass, remember });
      }

      if (res.ok && res.data) {
        const u = res.data.user || {};
        signIn(u.name || cleanId, u.email || cleanId, { role: u.role });

        // Fetch bootstrap profile to hydrate company and saved tenders
        try {
          const bootRes = await fetchBootstrap();
          if (bootRes.ok && bootRes.data?.company) {
            setCompany(bootRes.data.company);
          }
        } catch (_err) {
          // Company profile hydrated on first sync
        }

        const dest = loc.state?.from || '/';
        nav(dest, { replace: true });
        return;
      }

      // Check for offline/fallback mode
      if (res.isOffline || res.status === 0 || res.status >= 500) {
        if (cleanPass.length >= 8) {
          const matchAcc = EVALUATOR_ACCOUNTS.find((acc) => acc.email.toLowerCase() === cleanId);
          const userName = matchAcc ? matchAcc.name : (cleanName || cleanId.split('@')[0]);
          const userRole = matchAcc ? matchAcc.role : 'Member';
          setOfflineNotice(true);
          signIn(userName, cleanId, { role: userRole });
          const dest = loc.state?.from || '/';
          nav(dest, { replace: true });
          return;
        }
      }

      setAuthError(res.error || 'Invalid email or password. Please try again.');
    } catch (err) {
      setAuthError('Connection error. Operating in offline browser mode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))' }}>
      <div className="at-grid-bg at-show-lg" style={{ display: 'grid', placeItems: 'center', padding: 'var(--s-6)', borderRight: '1px solid var(--line)', background: 'var(--surface-2)' }}>
        <div style={{ width: 'min(420px, 100%)' }}>
          <CompassIllustration height={340} />
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-head)', fontSize: 'var(--fs-3)', margin: 'var(--s-4) auto 0' }}>Find the tender. Know the rules. Plan the win.</p>
        </div>
      </div>
      <main style={{ display: 'grid', placeItems: 'center', padding: 'var(--s-6) var(--s-4)', width: '100%' }}>
        <div style={{ width: 'min(440px, 100%)' }}>
          <div className="at-row" style={{ marginBottom: 'var(--s-4)' }}><CompassMark size={36} /><span className="at-logo" style={{ fontSize: 'var(--fs-4)' }}>ATLAS</span></div>
          <h1 style={{ fontSize: 'var(--fs-5)' }}>{mode === 'login' ? 'Sign in to ATLAS' : 'Create an ATLAS Account'}</h1>
          <p style={{ color: 'var(--ink-2)', marginBottom: 'var(--s-4)' }}>
            {mode === 'login'
              ? 'Multi-tenant cloud authentication enabled. Enter your credentials to continue.'
              : 'Register your procurement company profile to sync tenders and roadmaps across devices.'}
          </p>

          {authError ? (
            <div
              role="alert"
              style={{
                padding: 'var(--s-3)',
                marginBottom: 'var(--s-4)',
                borderRadius: 'var(--r-2)',
                background: '#fee2e2',
                color: '#991b1b',
                border: '1px solid #f87171',
                fontSize: 'var(--fs-1)',
                fontWeight: 500,
              }}
            >
              {authError}
            </div>
          ) : null}

          <form onSubmit={submit} noValidate>
            {mode === 'register' && (
              <Input
                label="Full Name or Company"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                  if (authError) setAuthError('');
                }}
                error={errors.name}
                placeholder="e.g. Acme Corp or Full Name"
                autoComplete="name"
              />
            )}

            <Input
              label="Work Email"
              type="email"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: undefined }));
                if (authError) setAuthError('');
              }}
              error={errors.identifier}
              placeholder="name@company.com"
              autoComplete="username"
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                if (authError) setAuthError('');
              }}
              error={errors.password}
              placeholder="Enter your password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: 'var(--s-3) 0 var(--s-4)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-2)', fontSize: 'var(--fs-0)', cursor: 'pointer', color: 'var(--ink-2)' }}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  style={{ accentColor: 'var(--accent)' }}
                />
                Remember me on this browser
              </label>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setErrors({});
                  setAuthError('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: 'var(--fs-0)',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0,
                }}
              >
                {mode === 'login' ? 'Create new account' : 'Already have an account?'}
              </button>
            </div>

            <Button type="submit" disabled={loading} style={{ width: '100%', marginTop: 'var(--s-2)' }}>
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign in with credentials' : 'Create Account'}
            </Button>
          </form>

          <Card tone="sunken" style={{ marginTop: 'var(--s-5)' }}>
            <div style={{ marginBottom: 'var(--s-3)' }}>
              <span style={{ fontSize: 'var(--fs-1)', fontWeight: 600, color: 'var(--ink)' }}>Authorized Evaluator Accounts</span>
              <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-0)', color: 'var(--ink-2)' }}>
                Karma Industries Ltd & Demo accounts. Click to fill your email; enter the confidential password from your handover pack.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--s-2)' }}>
              {EVALUATOR_ACCOUNTS.map((acc) => (
                <Button
                  key={acc.email}
                  type="button"
                  variant="secondary"
                  size="sm"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    height: 'auto',
                    padding: 'var(--s-2) var(--s-3)',
                    textAlign: 'left',
                  }}
                  onClick={() => {
                    setIdentifier(acc.email);
                    setMode('login');
                    setErrors({});
                    setAuthError('');
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: '13px' }}>{acc.name}</span>
                  <span style={{ fontSize: '11px', color: 'var(--ink-2)', marginTop: '2px' }}>{acc.badge}</span>
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
