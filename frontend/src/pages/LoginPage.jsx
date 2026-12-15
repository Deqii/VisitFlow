import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CircleCheck,
  Loader2,
  Lock,
  Mail,
  MapPin,
  TriangleAlert,
  User,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth, useLogin } from '../hooks/useAuth.js';

const HERO_THUMBS = [
  '/images/login-thumb-1.jpg',
  '/images/login-thumb-2.jpg',
  '/images/login-thumb-3.jpg',
];

const STEPS = [
  { label: 'Plan', icon: Calendar },
  { label: 'Visit', icon: MapPin },
  { label: 'Record result', icon: CircleCheck },
];

function getAlertMessage(loginError, sessionExpired) {
  if (loginError) {
    if (loginError.status === 401) {
      return 'Invalid email or password. Try again.';
    }

    const fields = loginError.fields ?? {};
    return fields.email || fields.password || loginError.message || null;
  }

  if (sessionExpired) {
    return 'Your session has ended. Please sign in again.';
  }

  return null;
}

export default function LoginPage() {
  const { sessionExpired } = useAuth();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const alertMessage = getAlertMessage(login.isError ? login.error : null, sessionExpired);
  const submitting = login.isPending;

  function handleChange(setter) {
    return (event) => {
      setter(event.target.value);
      if (login.isError) {
        login.reset();
      }
    };
  }

  function handleSubmit(event) {
    event.preventDefault();
    login.mutate({ email: email.trim(), password });
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <img className="login-hero-image" src="/images/login-hero.jpg" alt="" />
        <div className="login-hero-overlay" aria-hidden="true" />

        <div className="login-hero-top">
          <Logo variant="white" />
        </div>

        <div className="login-hero-content">
          <div className="login-hero-thumbs">
            {HERO_THUMBS.map((src) => (
              <img key={src} src={src} alt="" />
            ))}
          </div>

          <h1>Record and track field team visits.</h1>
          <p>Plan, visit, then record the result.</p>

          <div className="login-hero-steps">
            {STEPS.map(({ label, icon: Icon }) => (
              <div key={label} className="login-step">
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="login-form-panel">
        <div className="login-form">
          <h2>Sign in</h2>
          <p className="login-form-subtitle muted">Use your field team account.</p>

          {alertMessage ? (
            <div className="alert login-alert" role="alert">
              <TriangleAlert size={18} aria-hidden="true" />
              <span>{alertMessage}</span>
            </div>
          ) : null}

          <form className="login-form-fields" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <div className="fld">
              <Mail size={18} aria-hidden="true" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={handleChange(setEmail)}
                required
              />
            </div>

            <label className="field-label" htmlFor="password">
              Password
            </label>
            <div className="fld">
              <Lock size={18} aria-hidden="true" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={handleChange(setPassword)}
                required
              />
            </div>

            <button className="btn btn-primary login-submit" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="spin" size={18} aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="login-note">
            <User size={18} aria-hidden="true" />
            <span>Demo accounts are listed in the README.</span>
          </div>
        </div>
      </main>
    </div>
  );
}
