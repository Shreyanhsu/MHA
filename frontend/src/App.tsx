import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { useAuth } from "@/context/AuthContext";
import { Loader } from "@/components/Common/Loader";
import { ProtectedRoute } from "@/components/Auth/ProtectedRoute";
import { PublicRoute } from "@/components/Auth/PublicRoute";
import { AdminRoute } from "@/components/Auth/AdminRoute";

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

/* Admin Pages (lazy loaded) */
const AdminLayout = lazy(() => import("@/components/Admin/AdminLayout"));
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminAssessments = lazy(() => import("@/pages/admin/AdminAssessments"));
const AdminAnalytics = lazy(() => import("@/pages/admin/AdminAnalytics"));
const AdminResearch = lazy(() => import("@/pages/admin/research/ResearchDashboard"));
const AdminQuestions = lazy(() => import("@/pages/admin/AdminQuestions"));
const AdminEmotions = lazy(() => import("@/pages/admin/AdminEmotions"));
const AdminRiskAlerts = lazy(() => import("@/pages/admin/AdminRiskAlerts"));
const AdminReports = lazy(() => import("@/pages/admin/AdminReports"));
const AdminSettings = lazy(() => import("@/pages/admin/AdminSettings"));

function AppRoutes() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  /* ================= ADMIN SHELL ================= */
  if (isAdminRoute) {
    return (
      <AdminRoute>
        <Suspense fallback={<Loader fullScreen text="Loading admin..." />}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="assessments" element={<AdminAssessments />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="research" element={<AdminResearch />} />
              <Route path="questions" element={<AdminQuestions />} />
              <Route path="emotions" element={<AdminEmotions />} />
              <Route path="risk-alerts" element={<AdminRiskAlerts />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Routes>
        </Suspense>
      </AdminRoute>
    );
  }

  /* ================= MAIN APP SHELL ================= */
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden selection:bg-teal-500/20">
      {/* Fixed ambient gradient layer (visual only) */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-15%] left-[-15%] w-[800px] h-[800px] bg-teal-400/15 rounded-full blur-[140px] mix-blend-multiply" />
        <div className="absolute top-[5%] right-[-10%] w-[650px] h-[650px] bg-blue-400/15 rounded-full blur-[140px] mix-blend-multiply" />
        <div className="absolute bottom-[-20%] left-[20%] w-[750px] h-[750px] bg-purple-400/15 rounded-full blur-[140px] mix-blend-multiply opacity-60" />
      </div>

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
  );
}

function App() {
  const { initializing } = useAuth();

  if (initializing) {
    return <Loader fullScreen text="Loading..." />;
  }

  return (
    <BrowserRouter>
      <AppRoutes />
      <Analytics />
    </BrowserRouter>
  );
}

export default App;
