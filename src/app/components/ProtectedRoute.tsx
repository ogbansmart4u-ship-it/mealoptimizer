import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { INITIAL_AUTH_CALLBACK } from "../../lib/supabase";

function hasActiveAuthCallback(): boolean {
  if (typeof window === "undefined") return false;
  const search = window.location.search || "";
  const hash = window.location.hash || "";
  if (search.includes("error=") || hash.includes("error=")) return false;
  return (
    search.includes("code=") ||
    hash.includes("access_token=") ||
    hash.includes("refresh_token=")
  );
}

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const authCallbackInFlight = hasActiveAuthCallback() || (loading && INITIAL_AUTH_CALLBACK.hasTokens);

  const isGuestMode = typeof window !== "undefined" && (
    localStorage.getItem("mealoptimiza_guest_mode") === "true" ||
    new URLSearchParams(window.location.search).get("demo") === "true" ||
    new URLSearchParams(window.location.search).get("tour") === "true"
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const search = new URLSearchParams(window.location.search);
      if (search.get("demo") === "true" || search.get("tour") === "true") {
        try {
          localStorage.setItem("mealoptimiza_guest_mode", "true");
        } catch {}
      }
    }
  }, []);

  useEffect(() => {
    // Never bounce back to /login while auth is loading OR an OAuth callback (?code= / #access_token=) is being exchanged
    if (!loading && !user && !isGuestMode && !authCallbackInFlight) {
      navigate("/login", { replace: true });
    }
  }, [user, loading, navigate, isGuestMode, authCallbackInFlight]);

  // Show loading state while checking auth or completing OAuth callback
  if (loading || (authCallbackInFlight && !user)) {
    return (
      <div className="min-h-screen bg-canvas-organic dark:bg-[#0F1412] flex items-center justify-center">
        <div className="text-[#164E3D] dark:text-emerald-400 font-semibold text-sm">
          {authCallbackInFlight ? "Completing sign in..." : "Loading..."}
        </div>
      </div>
    );
  }

  // Allow children if authenticated OR in guest demo mode
  if (!user && !isGuestMode) {
    return null;
  }

  return <>{children}</>;
}
