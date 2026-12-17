import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import type { User } from "../../api/services";
import { Loading } from "../ui";

/** Where a user lands after logging in: admins → admin dashboard, unfinished profiles → set-up page. */
export function homeFor(user: User, from?: string) {
  if (user.role === "ADMIN") return from?.startsWith("/admin") ? from : "/admin";
  if (user.profile_completion != null && user.profile_completion < 100) return "/setup-profile";
  return from && !from.startsWith("/admin") ? from : "/dashboard";
}

/** Pages for logged-in users. role="ADMIN" pages are only for admins, role="USER" only for job seekers. */
export function RequireAuth({ role, children }: { role?: "USER" | "ADMIN"; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading text="Loading your account…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && user.role !== role) return <Navigate to={user.role === "ADMIN" ? "/admin" : "/dashboard"} replace />;
  return <>{children}</>;
}

/** Login, sign-up and password pages: logged-in users go straight to their home page. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (user) return <Navigate to={homeFor(user, (location.state as any)?.from)} replace />;
  return <>{children}</>;
}
