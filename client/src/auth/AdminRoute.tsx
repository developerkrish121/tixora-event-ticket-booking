import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function AdminRoute() {
  const { loading, user } = useAuth();
  if (loading)
    return (
      <main className="mx-auto max-w-7xl px-6 py-16">
        Loading authentication…
      </main>
    );
  if (!user) return <Navigate to="/login" replace />;
  return user.role === "admin" ? (
    <Outlet />
  ) : (
    <Navigate to="/dashboard" replace />
  );
}
