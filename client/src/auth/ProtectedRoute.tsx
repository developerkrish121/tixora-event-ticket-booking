import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function ProtectedRoute() {
  const { loading, user } = useAuth();
  if (loading) return <p className="p-6">Loading authentication…</p>;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
