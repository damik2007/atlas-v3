// RequireAuth: route wrapper. Redirects to /login when there is no user. /login, /about and /help are left outside it by routes.jsx.
// Demo sign-in only: no password is ever collected or stored.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks.js';

export default function RequireAuth() {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}
