import { Link, useLocation } from "react-router";
import { useAuth } from "@/auth/authContext";

function AppHeader({ onNewTrip }) {
  const { user, loading, configured } = useAuth();
  const location = useLocation();
  const onAuthPage = ["/login", "/signup"].includes(location.pathname);

  return (
    <header className="header">
      <Link to="/" className="website-name" aria-label="Travel Planner home">
        <span aria-hidden="true">✈️</span> Travel Planner
      </Link>

      <div className="header-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onNewTrip} aria-label="New trip">
          +<span className="header-btn-label"> New trip</span>
        </button>

        {/* Nothing until we know if there's a session, so the button doesn't flicker */}
        {configured && !loading && user && (
          <Link to="/account" className="header-account" aria-label={`Account: ${user.email}`}>
            <span className="avatar" aria-hidden="true">{user.email?.[0]?.toUpperCase() ?? "?"}</span>
            <span className="header-email">{user.email}</span>
          </Link>
        )}
        {configured && !loading && !user && !onAuthPage && (
          <Link to="/login" state={{ from: location }} className="btn btn-ghost btn-sm">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

export default AppHeader;
