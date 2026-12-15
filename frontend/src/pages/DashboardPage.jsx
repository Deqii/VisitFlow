import { LogOut } from 'lucide-react';
import Logo from '../components/Logo.jsx';

export default function DashboardPage({ user, onSignOut, signingOut }) {
  const initial = user.name?.charAt(0).toUpperCase() ?? '?';

  return (
    <div className="app-shell">
      <header className="app-header">
        <Logo />

        <div className="app-user">
          <span className="avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="app-user-meta">
            <strong>{user.name}</strong>
            <span className="muted">Sales</span>
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onSignOut}
            disabled={signingOut}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </header>

      <main className="app-main">
        <h1 className="page-title">Visit plans</h1>
      </main>
    </div>
  );
}
