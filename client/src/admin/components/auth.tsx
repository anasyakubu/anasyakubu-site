import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api } from "../../lib/api";

export interface AdminMe { id: string; name: string; email: string; role: "superadmin" | "editor" }

const AuthContext = createContext<{ user: AdminMe | null; setUser: (u: AdminMe | null) => void; loading: boolean }>({ user: null, setUser: () => {}, loading: true });

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminMe | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // Probe the session once; a 401 here simply means "not signed in yet".
    api.get<AdminMe>("/admin/auth/me", { validateStatus: (s) => s === 200 || s === 401 })
      .then((r) => setUser(r.status === 200 ? r.data : null)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  return <AuthContext.Provider value={{ user, setUser, loading }}>{children}</AuthContext.Provider>;
}

export const useAdminAuth = () => useContext(AuthContext);

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAdminAuth();
  const location = useLocation();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-paper"><span className="h-6 w-6 animate-spin rounded-full border-2 border-ink/15 border-t-ink" role="status" aria-label="Checking your session" /></div>;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
