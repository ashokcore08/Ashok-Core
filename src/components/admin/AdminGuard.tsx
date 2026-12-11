import { Navigate, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function AdminGuard() {
  const { loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-50 p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-royal-600 border-t-transparent" />
          <p className="text-sm font-semibold text-navy-900">
            Verifying administrator session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}

export function AdminOnlyNotice() {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-royal-200 bg-royal-50 px-3 py-2 text-xs font-semibold text-royal-800">
      <ShieldAlert className="h-4 w-4 shrink-0 text-royal-600" />
      <span>Single Authorized Administrator Portal</span>
    </div>
  );
}
