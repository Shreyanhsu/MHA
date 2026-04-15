import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loader } from "@/components/Common/Loader";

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
            {/* Public Pages (unauthenticated landing) */}
            <Route path="/landing" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* App Flow Pages */}
            <Route path="/processing-result" element={<ProcessingResult />} />
            <Route path="/questionnaire" element={<Questionnaire />} />
            <Route path="/results" element={<Results />} />
            <Route path="/results/:assessmentId" element={<Results />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/" element={<Homepage />} />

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
