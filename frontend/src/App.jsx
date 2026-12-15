import { Loader2 } from 'lucide-react';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import { useAuth, useLogout } from './hooks/useAuth.js';

export default function App() {
  const { user, isLoading, isAuthenticated, sessionExpired } = useAuth();
  const logout = useLogout();

  if (isLoading) {
    return (
      <div className="app-loading">
        <Loader2 className="spin" size={24} aria-hidden="true" />
        <span>Loading...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage sessionExpired={sessionExpired} />;
  }

  return (
    <DashboardPage
      user={user}
      onSignOut={() => logout.mutate()}
      signingOut={logout.isPending}
    />
  );
}
