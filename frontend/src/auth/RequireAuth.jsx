import { Navigate, useLocation } from "react-router";
import { useAuth } from "./authContext";

// Wraps a page that needs a signed-in user. Signed-out visitors go to
// /login, which sends them back here after signing in (location.state.from).
export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="page" aria-busy="true">
        <div className="state-box"><p>Loading…</p></div>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}
