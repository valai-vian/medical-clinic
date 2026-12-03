import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { getAdminSession } from '../../services/storage';
import type { AdminSession } from '../../types/clinic';

export function AdminAuthGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<AdminSession | null>(null);

  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const current = await getAdminSession();
        if (active) {
          setSession(current);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (checking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-cream dark:bg-[#16120e] text-green-deep dark:text-tan">
        <Loader2 className="w-7 h-7 animate-spin" />
        <span className="text-sm font-medium">Checking clinic session...</span>
      </div>
    );
  }

  if (!session?.authenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}
