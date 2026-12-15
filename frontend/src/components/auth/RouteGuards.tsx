import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute() {
  const { isAuthenticated, isRestoring } = useAuth();
  const location = useLocation();

  if (isRestoring) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] text-[#141312] grid place-items-center p-6">
        <div className="text-center space-y-2">
          <p className="font-mono-label text-[11px] uppercase text-black/45">SplitSmart</p>
          <p className="text-[14px] text-black/70">Verifying your session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isRestoring } = useAuth();

  if (isRestoring) {
    return (
      <div className="min-h-screen bg-[#F6F4EF] text-[#141312] grid place-items-center p-6">
        <p className="text-[14px] text-black/65">Loading…</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
