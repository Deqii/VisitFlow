import { LogOut } from 'lucide-react';
import Logo from './Logo.jsx';
import { getInitial } from '../utils/format.js';

export default function Header({ user, onSignOut, signingOut }) {
  return (
    <header className="app-header">
      <Logo />

      <div className="app-user">
        <span className="avatar" aria-hidden="true">
          {getInitial(user?.name)}
        </span>
        <span className="app-user-meta">
          <strong>{user?.name}</strong>
          <span className="muted">Sales</span>
        </span>
        <button
          type="button"
          className="btn btn-secondary signout-btn"
          onClick={onSignOut}
          disabled={signingOut}
        >
          <LogOut size={18} aria-hidden="true" />
          <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
        </button>
      </div>
    </header>
  );
}
