import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loader } from "@/components/Common/Loader";

interface PublicRouteProps {
  children: React.ReactNode;
}

/**
 * PublicRoute - For pages that should only be accessible when NOT logged in
 * If authenticated, redirects to homepage
 */
export function PublicRoute({ children }: PublicRouteProps) {
  const { isAuthenticated, initializing } = useAuth();

  // Show loader while checking auth state
  if (initializing) {
    return <Loader fullScreen text="Loading..." />;
  }

  // Redirect to homepage if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // User is not authenticated, render public content
  return <>{children}</>;
}
