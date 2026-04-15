import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { adminApi } from "@/services/admin.service";

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsAdmin(false);
      return;
    }
    adminApi
      .verify()
      .then(() => setIsAdmin(true))
      .catch(() => setIsAdmin(false));
  }, [isAuthenticated]);

  // Optional: prevent flicker during hydration
  if (loading) return null;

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
          to={isAuthenticated ? "/" : "/landing"}
          className="text-xl font-bold tracking-tighter text-gray-900 hover:opacity-80 transition-opacity"
        >
          MHA
        </Link>

        {/* LINKS */}
        <div className="flex items-center gap-8 text-sm font-medium">
          {!isAuthenticated ? (
            <>
              <Link
                to="/landing"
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
              <Link
                to="/"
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
                to="/profile"
                className="text-gray-700 hover:text-teal-600 transition-colors"
              >
                Profile
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="
                    px-3 py-1.5
                    text-xs font-semibold uppercase tracking-wider
                    bg-teal-600 text-white
                    rounded-full
                    hover:bg-teal-500
                    transition-all
                    shadow-lg shadow-teal-600/20
                  "
                >
                  Admin
                </Link>
              )}

              <button
                onClick={() => {
                  logout();
                  navigate("/landing");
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
