import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { useAuth } from "../context/auth-context";
import { LoadingBox } from "./Status";

// Like RequireAuth, but only admins may enter.
// IMPORTANT: this only hides the page. The real protection is on the server (every /api/admin route
// checks the role), so a clever visitor still gets "403 Forbidden" there.
export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingBox text="Checking your login..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "ADMIN") {
    return (
      <section className="mx-auto max-w-md text-center">
        <h1 className="text-3xl font-bold text-slate-900">Not allowed</h1>
        <p className="mt-2 text-sm text-slate-500">This page is only for shop admins.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">
          Back to the shop
        </Link>
      </section>
    );
  }
  return children;
}
