import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { useAuth } from "@/context/AuthContext";
import { parseAuthError } from "@/lib/authErrors";
import {
  showLoginAuthErrorToast,
  showLoginSuccessToast,
} from "@/lib/authToasts";
import {
  createRequestId,
  hashEmail,
  logLogin,
  maskEmail,
} from "@/lib/loginLogger";

const DEMO_EMAIL = "demo@student.mha";
const DEMO_PASSWORD = "demo1234";

export default function Login() {
  const navigate = useNavigate();
  const { login, loginDemo } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const requestId = createRequestId();
    const started = performance.now();
    const emailMask = maskEmail(email);
    let emailHash: string | null = null;
    try {
      if (email) emailHash = await hashEmail(email);
    } catch {
      emailHash = null;
    }

    logLogin({
      event: "LOGIN_UI_START",
      stage: "UI_START",
      request_id: requestId,
      email_mask: emailMask,
      email_hash: emailHash,
    });

    try {
      if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
        await loginDemo();
        logLogin({
          event: "LOGIN_UI_SUCCESS",
          stage: "UI_SUCCESS",
          request_id: requestId,
          email_mask: emailMask,
          email_hash: emailHash,
          duration_ms: Math.round(performance.now() - started),
          http_status: null,
          demo: true,
        });
        showLoginSuccessToast();
        navigate("/");
        return;
      }

      await login(email, password, requestId);

      logLogin({
        event: "LOGIN_UI_SUCCESS",
        stage: "UI_SUCCESS",
        request_id: requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        duration_ms: Math.round(performance.now() - started),
        http_status: 200,
        auth_success: true,
      });
      showLoginSuccessToast();
      navigate("/");
    } catch (err: any) {
      const responseData = err?.response?.data ?? null;
      const detail =
        responseData && typeof responseData === "object"
          ? (responseData as { detail?: unknown }).detail
          : responseData;
      const httpStatus = err?.response?.status ?? null;
      const parsed = parseAuthError(err);

      logLogin({
        event: "LOGIN_UI_FAIL",
        stage: "UI_FAIL",
        request_id:
          (err?.response?.headers?.["x-request-id"] as string | undefined) ||
          requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        duration_ms: Math.round(performance.now() - started),
        http_status: httpStatus,
        exception_class: err?.name || "Error",
        exception_type: err?.name || "Error",
        error_message: err?.message,
        response_detail: responseData,
        backend_exception: detail,
        public_error_code: parsed.code,
        auth_success: false,
      });
      showLoginAuthErrorToast(parsed, {
        onGoSignup: () => navigate("/signup"),
      });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* AURORA BACKGROUND */}
      <div className="absolute inset-0">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] bg-teal-300/25 rounded-full blur-[160px]" />
        <div className="absolute top-1/3 -right-40 w-[620px] h-[620px] bg-sky-300/25 rounded-full blur-[180px]" />
        <div className="absolute bottom-0 left-1/4 w-[420px] h-[420px] bg-emerald-200/20 rounded-full blur-[160px]" />
      </div>

      <div className="relative z-10 flex items-center min-h-screen">
        <Container className="max-w-md py-20">
          {/* GLASS CARD */}
          <div className="backdrop-blur-[30px] bg-white/[0.15] border border-white/30 rounded-3xl shadow-[0_30px_90px_-40px_rgba(0,0,0,0.45)] px-8 py-10 sm:px-12 sm:py-12 transition-all duration-700 animate-[fadeUp_0.8s_ease-out] hover:-translate-y-1 hover:shadow-[0_45px_120px_-45px_rgba(0,0,0,0.55)]">
            
            {/* HEADER */}
            <div className="mb-10">
              <p className="text-xs uppercase tracking-[0.35em] text-teal-700 font-medium">
                Student Mental Health Assessment
              </p>

              <h1 className="mt-4 text-3xl font-semibold text-gray-800">
                Welcome back
              </h1>

              <p className="mt-4 text-sm text-gray-600">
                Log in securely to continue your assessment journey.
              </p>
            </div>



            {/* FORM */}
            <form onSubmit={handleLogin} className="space-y-8">
              <GlassInput
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <GlassInput
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Button className="w-full py-3 text-base">
                Log In
              </Button>

              <div className="flex justify-between text-sm text-gray-600">
                <Link to="/reset-password" className="hover:text-teal-700 hover:underline">
                  Forgot password?
                </Link>

                <Link to="/signup" className="text-teal-700 font-medium hover:underline">
                  Create account
                </Link>
              </div>
            </form>
          </div>
        </Container>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

/* GLASS INPUT */
function GlassInput({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="group">
      <label className="block text-sm text-gray-700 mb-2 group-focus-within:text-teal-700 transition">
        {label}
      </label>
      <div className="rounded-xl bg-white/35 backdrop-blur-md border border-white/40 transition-all duration-300 group-hover:bg-white/45 group-focus-within:bg-white/55 group-focus-within:border-teal-300 group-focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.15)]">
        <input
          {...props}
          className="w-full bg-transparent px-4 py-3 text-gray-800 focus:outline-none"
        />
      </div>
    </div>
  );
}
