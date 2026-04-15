import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loader } from "@/components/Common/Loader";
import { ProtectedRoute } from "@/components/Auth/ProtectedRoute";
import { PublicRoute } from "@/components/Auth/PublicRoute";

/* Navigation */
import Navbar from "@/components/Navigation/Navbar";

/* Public Pages */
import Home from "@/pages/Home";
import Login from "@/pages/auth/Login";
import Signup from "@/pages/auth/Signup";
import ResetPassword from "@/pages/auth/ResetPassword";

/* App Flow Pages */
import Questionnaire from "@/pages/Questionnaire";
import ProcessingResult from "@/pages/ProcessingResult";
import Results from "@/pages/Results";
import Homepage from "@/pages/Homepage";
import Profile from "@/pages/Profile";
import NotFound from "@/pages/NotFound";
import ErrorPage from "@/pages/ErrorPage";

function App() {
  const { initializing } = useAuth();

  if (initializing) {
    return <Loader fullScreen text="Loading..." />;
  }

  return (
    <BrowserRouter>
      {/* ================= GLOBAL BACKGROUND SYSTEM ================= */}
      {/* This provides a consistent ambient background across all pages */}
      <div className="relative min-h-screen w-full overflow-x-hidden selection:bg-teal-500/20">
        
        {/* Fixed ambient gradient layer (visual only) */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-15%] left-[-15%] w-[800px] h-[800px] bg-teal-400/15 rounded-full blur-[140px] mix-blend-multiply" />
          <div className="absolute top-[5%] right-[-10%] w-[650px] h-[650px] bg-blue-400/15 rounded-full blur-[140px] mix-blend-multiply" />
          <div className="absolute bottom-[-20%] left-[20%] w-[750px] h-[750px] bg-purple-400/15 rounded-full blur-[140px] mix-blend-multiply opacity-60" />
        </div>

        {/* ================= APP SHELL ================= */}
        {/* Navbar stays fixed and above background */}
        <Navbar />

        {/* Route content lives above background but below navbar */}
        <main className="relative z-10">
          <Routes>
            {/* Public Pages (only accessible when NOT logged in) */}
            <Route path="/landing" element={
              <PublicRoute>
                <Home />
              </PublicRoute>
            } />
            <Route path="/login" element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            } />
            <Route path="/signup" element={
              <PublicRoute>
                <Signup />
              </PublicRoute>
            } />
            <Route path="/reset-password" element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            } />

            {/* Protected Pages (require authentication) */}
            <Route path="/" element={
              <ProtectedRoute>
                <Homepage />
              </ProtectedRoute>
            } />
            <Route path="/questionnaire" element={
              <ProtectedRoute>
                <Questionnaire />
              </ProtectedRoute>
            } />
            <Route path="/processing-result" element={
              <ProtectedRoute>
                <ProcessingResult />
              </ProtectedRoute>
            } />
            <Route path="/results" element={
              <ProtectedRoute>
                <Results />
              </ProtectedRoute>
            } />
            <Route path="/results/:assessmentId" element={
              <ProtectedRoute>
                <Results />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            {/* Error / Fallback */}
            <Route path="/error" element={<ErrorPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
