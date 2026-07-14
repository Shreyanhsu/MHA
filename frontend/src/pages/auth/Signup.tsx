import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { signup } from "@/services/auth.service";
import { useAuth } from "@/context/AuthContext";
import { parseAuthError } from "@/lib/authErrors";
import {
  showSignupAuthErrorToast,
  showSignupRateLimitProgressToast,
  showSignupSuccessToast,
  showSignupValidationToast,
} from "@/lib/authToasts";
import {
  createRequestId,
  hashEmail,
  logSignup,
  maskEmail,
} from "@/lib/signupLogger";

const FIELD_ORDER = [
  "fullName",
  "email",
  "password",
  "dob",
  "college",
  "course",
  "year",
] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function Signup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    dob: "",
    college: "",
    course: "",
    year: "",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitStatus, setRateLimitStatus] = useState<string | null>(null);
  /** Synchronous guard — blocks Enter / double-click before React re-renders. */
  const signupInFlightRef = useRef(false);

  // 🔐 Logged-in users should never see signup
  if (user) {
    return <Navigate to="/" replace />;
  }

  const focusFirstInvalidField = () => {
    const el = formRef.current;
    if (!el) return;
    for (const name of FIELD_ORDER) {
      const value = form[name];
      if (!value) {
        const control = el.querySelector<
          HTMLInputElement | HTMLSelectElement
        >(`[name="${name}"]`);
        control?.focus();
        return;
      }
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    if (signupInFlightRef.current || isSubmitting) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    logSignup({
      event: "SIGNUP_BUTTON_CLICKED",
      stage: "UI",
      request_id: null,
    });

    if (signupInFlightRef.current || isSubmitting) {
      logSignup({
        event: "SIGNUP_DUPLICATE_CLICK_PREVENTED",
        stage: "UI",
        request_id: null,
      });
      return;
    }

    signupInFlightRef.current = true;
    setIsSubmitting(true);
    setError("");
    setRateLimitStatus(null);

    const requestId = createRequestId();
    const started = performance.now();
    const emailMask = maskEmail(form.email);
    let emailHash: string | null = null;
    try {
      if (form.email) emailHash = await hashEmail(form.email);
    } catch {
      emailHash = null;
    }

    logSignup({
      event: "SIGNUP_LOADING_STARTED",
      stage: "UI",
      request_id: requestId,
      email_mask: emailMask,
      email_hash: emailHash,
    });

    logSignup({
      event: "SIGNUP_UI_START",
      stage: "UI_START",
      request_id: requestId,
      email_mask: emailMask,
      email_hash: emailHash,
    });

    // Basic validation (frontend only)
    if (
      !form.fullName ||
      !form.email ||
      !form.password ||
      !form.dob ||
      !form.college ||
      !form.course ||
      !form.year
    ) {
      logSignup({
        event: "SIGNUP_UI_VALIDATION_FAIL",
        stage: "VALIDATION",
        request_id: requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        error_class: "VALIDATION_ERROR",
      });
      logSignup({
        event: "SIGNUP_LOADING_FINISHED",
        stage: "UI",
        request_id: requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        duration_ms: Math.round(performance.now() - started),
      });
      setError("");
      showSignupValidationToast();
      signupInFlightRef.current = false;
      setIsSubmitting(false);
      // Focus after controls are re-enabled
      queueMicrotask(() => focusFirstInvalidField());
      return;
    }

    logSignup({
      event: "SIGNUP_UI_VALIDATION_OK",
      stage: "VALIDATION",
      request_id: requestId,
      email_mask: emailMask,
      email_hash: emailHash,
    });

    try {
      const data = await signup(
        {
          email: form.email,
          password: form.password,
          full_name: form.fullName,
          date_of_birth: form.dob, // input[type="date"] → YYYY-MM-DD
          college_name: form.college,
          course_name: form.course,
          course_year: Number(form.year),
        },
        requestId,
        {
          onRateLimitRetry: ({ attempt, maxAttempts }) => {
            setRateLimitStatus(
              `Many students are registering right now.\nTrying again...\nAttempt ${attempt} of ${maxAttempts}.`
            );
            showSignupRateLimitProgressToast(attempt, maxAttempts);
          },
        }
      );

      setRateLimitStatus(null);

      logSignup({
        event: "SIGNUP_UI_SUCCESS",
        stage: "UI_SUCCESS",
        request_id: requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        duration_ms: Math.round(performance.now() - started),
        user_id: data?.user_id ?? null,
        auth_success: true,
        profile_success: true,
        http_status: 201,
      });

      showSignupSuccessToast();
      await sleep(2000);
      navigate("/login");
    } catch (err: any) {
      const responseData = err?.response?.data ?? null;
      const detail =
        responseData && typeof responseData === "object"
          ? (responseData as { detail?: unknown }).detail
          : responseData;
      const detailObj =
        detail && typeof detail === "object"
          ? (detail as Record<string, unknown>)
          : null;
      const httpStatus = err?.response?.status ?? null;
      const parsed = parseAuthError(err);

      logSignup({
        event: "SIGNUP_UI_FAILED",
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
        supabase_error_code:
          (typeof detailObj?.code === "string" ? detailObj.code : null) ??
          (typeof detailObj?.error_code === "string"
            ? detailObj.error_code
            : null) ??
          (typeof detailObj?.supabase_error_code === "string"
            ? detailObj.supabase_error_code
            : null),
        supabase_message:
          (typeof detailObj?.message === "string" ? detailObj.message : null) ??
          (typeof detailObj?.msg === "string" ? detailObj.msg : null) ??
          (typeof detail === "string" ? detail : null),
        auth_success: false,
        profile_success: false,
      });

      setRateLimitStatus(null);
      setError("");
      showSignupAuthErrorToast(parsed, {
        onGoLogin: () => navigate("/login"),
      });
    } finally {
      logSignup({
        event: "SIGNUP_LOADING_FINISHED",
        stage: "UI",
        request_id: requestId,
        email_mask: emailMask,
        email_hash: emailHash,
        duration_ms: Math.round(performance.now() - started),
      });
      // Re-enable all fields + button after success or failure
      signupInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Container className="max-w-4xl pt-14 pb-24">
      {/* GLASS SIGNUP CARD */}
      <div className="backdrop-blur-[30px] bg-white/[0.15] border border-white/30 rounded-3xl shadow-[0_35px_100px_-40px_rgba(0,0,0,0.45)] px-8 py-12 sm:px-16 sm:py-16 animate-[fadeUp_0.9s_ease-out]">
        
        {/* BRAND / INTRO */}
        <div className="max-w-xl mb-14">
          <p className="text-xs uppercase tracking-[0.35em] text-teal-700 font-medium">
            Student Mental Health Assessment
          </p>

          <h1 className="mt-4 text-4xl font-semibold text-gray-800">
            Begin your assessment journey
          </h1>

          <p className="mt-5 text-gray-600 leading-relaxed">
            A private, research-driven platform to assess mental pressure,
            emotional wellbeing, and academic stress among students.
          </p>
        </div>

        <form ref={formRef} className="space-y-16" onSubmit={handleSignup}>
          {/* STUDENT DETAILS */}
          <Section title="Student Account Details">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <GlassInput
                label="Full Name"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <GlassInput
                label="Email Address"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <GlassInput
                label="Password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <GlassInput
                label="Date of Birth"
                type="date"
                name="dob"
                value={form.dob}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
          </Section>

          {/* ACADEMIC INFO */}
          <Section title="Academic Information">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <GlassInput
                label="College / University"
                name="college"
                value={form.college}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <GlassInput
                label="Course / Program"
                name="course"
                value={form.course}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <GlassSelect
                label="Current Year of Study"
                name="year"
                value={form.year}
                onChange={handleChange}
                disabled={isSubmitting}
                options={[
                  { label: "Select your year", value: "" },
                  { label: "1st Year", value: "1" },
                  { label: "2nd Year", value: "2" },
                  { label: "3rd Year", value: "3" },
                  { label: "4th Year", value: "4" },
                ]}
              />
            </div>
          </Section>

          {isSubmitting && (
            <div
              className="rounded-xl border border-teal-200/60 bg-teal-50/50 px-4 py-3 text-sm text-teal-900"
              role="status"
              aria-live="polite"
            >
              {rateLimitStatus ? (
                rateLimitStatus.split("\n").map((line) => (
                  <p
                    key={line}
                    className={
                      line.startsWith("Attempt")
                        ? "mt-1 font-medium text-teal-900"
                        : line.startsWith("Trying")
                          ? "mt-1 text-teal-800/90"
                          : "font-medium"
                    }
                  >
                    {line}
                  </p>
                ))
              ) : (
                <>
                  <p className="font-medium">Creating your account...</p>
                  <p className="mt-1 text-teal-800/90">Please wait.</p>
                  <p className="mt-1 text-teal-800/90">
                    Do not refresh or click again.
                  </p>
                </>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          {/* ACTION */}
          <div className="pt-6 flex flex-wrap items-center gap-4">
            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="inline-flex items-center gap-2 px-16 py-3 text-base font-medium hover:translate-y-[-2px] hover:shadow-lg transition-all disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <span
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden
                  />
                  Creating Account...
                </>
              ) : (
                "Create Student Account"
              )}
            </Button>

            {error && !isSubmitting && (
              <Button
                type="submit"
                variant="secondary"
                disabled={isSubmitting}
                className="px-8 py-3 text-base font-medium"
              >
                Try Again
              </Button>
            )}
          </div>

          <p className="text-sm text-gray-600">
            Already registered?{" "}
            <Link
              to="/login"
              className={`text-teal-700 font-medium hover:underline ${
                isSubmitting ? "pointer-events-none opacity-50" : ""
              }`}
              tabIndex={isSubmitting ? -1 : undefined}
              aria-disabled={isSubmitting}
            >
              Log in
            </Link>
          </p>

          <p className="text-xs text-gray-500 max-w-md">
            Your data is confidential and used only for assessment
            and academic research.
          </p>
        </form>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </Container>
  );
}

/* ───────── COMPONENTS (UNCHANGED UI) ───────── */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-6">
        {title}
      </h2>
      {children}
    </section>
  );
}

function GlassInput({
  label,
  disabled,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`group ${disabled ? "opacity-60" : ""}`}>
      <label className="block text-sm text-gray-700 mb-2 group-focus-within:text-teal-700 transition">
        {label}
      </label>
      <div className="rounded-xl bg-white/35 backdrop-blur-md border border-white/40 transition-all duration-300 group-hover:bg-white/45 group-focus-within:bg-white/55 group-focus-within:border-teal-300 group-focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.15)]">
        <input
          {...props}
          disabled={disabled}
          className="w-full bg-transparent px-4 py-3 text-gray-800 focus:outline-none disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );
}

function GlassSelect({
  label,
  options,
  disabled,
  ...props
}: {
  label: string;
  options: { label: string; value: string }[];
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`group md:col-span-2 ${disabled ? "opacity-60" : ""}`}>
      <label className="block text-sm text-gray-700 mb-2 group-focus-within:text-teal-700 transition">
        {label}
      </label>
      <div className="rounded-xl bg-white/35 backdrop-blur-md border border-white/40 transition-all duration-300 group-hover:bg-white/45 group-focus-within:bg-white/55 group-focus-within:border-teal-300 group-focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.15)]">
        <select
          {...props}
          disabled={disabled}
          className="w-full bg-transparent px-4 py-3 text-gray-800 focus:outline-none disabled:cursor-not-allowed"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
