import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();

  // Optional: prevent flicker during hydration
  if (loading) return null;

  const isAuthenticated = Boolean(user);

  return (
    <header
      className="
        fixed top-0 left-0 w-full z-50
        backdrop-blur-xl
        bg-black/10
        shadow-[0_1px_30px_rgba(0,0,0,0.08)]
      "
    >
      <nav className="mx-auto max-w-7xl px-6 h-16 flex justify-between items-center">
        
        {/* LOGO → always routes to correct home */}
        <Link
          to={isAuthenticated ? "/dashboard" : "/"}
          className="text-xl font-bold tracking-tighter text-gray-900 hover:opacity-80 transition-opacity"
        >
          MHA
        </Link>

        {/* LINKS */}
        <div className="flex items-center gap-8 text-sm font-medium">
          {!isAuthenticated ? (
            <>
              <Link
                to="/"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Home
              </Link>

              <Link
                to="/login"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="
                  px-5 py-2
                  bg-gray-900 text-white
                  rounded-full
                  hover:bg-gray-800
                  transition-all
                  shadow-lg shadow-gray-900/10
                  active:scale-95
                "
              >
                Sign Up
              </Link>
            </>
          ) : (
            <>
              {/* Logged-in Home (Dashboard) */}
              <Link
                to="/dashboard"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Home
              </Link>

              <Link
                to="/questionnaire"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Assessment
              </Link>

              <Link
                to="/dashboard"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Dashboard
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="
                  px-4 py-2
                  text-gray-600
                  hover:text-red-600
                  rounded-lg
                  transition-colors
                "
              >
                Logout
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
