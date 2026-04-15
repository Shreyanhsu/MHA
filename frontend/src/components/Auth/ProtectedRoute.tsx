import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loader } from "@/components/Common/Loader";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * ProtectedRoute - Ensures user is authenticated before accessing route
 * If not authenticated, redirects to landing page
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, initializing } = useAuth();

  // Show loader while checking auth state
  if (initializing) {
    return <Loader fullScreen text="Loading..." />;
  }

  // Redirect to landing if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/landing" replace />;
  }

  // User is authenticated, render protected content
  return <>{children}</>;
}
