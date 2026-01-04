import { useState } from "react";
import { Link } from "react-router-dom";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";

export default function ResetPassword() {
  const [email, setEmail] = useState("");

  return (
    <Container className="max-w-md pt-14 pb-24">
      {/* GLASS CARD */}
      <div
        className="
          backdrop-blur-[30px]
          bg-white/[0.15]
          border border-white/30
          rounded-3xl
          shadow-[0_30px_90px_-40px_rgba(0,0,0,0.45)]
          px-8 py-10 sm:px-12 sm:py-12
          transition-all duration-700 ease-out
          animate-[fadeUp_0.8s_ease-out]
          hover:translate-y-[-4px]
          hover:shadow-[0_45px_120px_-45px_rgba(0,0,0,0.55)]
        "
      >
        {/* HEADER */}
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.35em] text-teal-700 font-medium">
            Student Mental Health Assessment
          </p>

          <h1 className="mt-4 text-3xl font-semibold text-gray-800">
            Reset your password
          </h1>

          <p className="mt-4 text-sm text-gray-600 leading-relaxed">
            Enter your registered email address and we’ll send you a secure
            link to reset your password.
          </p>
        </div>

        {/* FORM */}
        <form className="space-y-10">
          <GlassInput
            label="Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Button className="w-full py-3 text-base font-medium transition-all duration-500 hover:translate-y-[-2px] hover:shadow-lg">
            Send Reset Link
          </Button>

          <div className="text-center text-sm text-gray-600">
            Remembered your password?{" "}
            <Link
              to="/login"
              className="text-teal-700 font-medium hover:underline"
            >
              Back to login
            </Link>
          </div>

          <p className="text-xs text-gray-500 text-center max-w-sm mx-auto">
            For security reasons, the reset link will expire after a short
            time.
          </p>
        </form>
      </div>

      {/* ENTRANCE ANIMATION */}
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </Container>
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
      <div
        className="
          rounded-xl bg-white/35 backdrop-blur-md
          border border-white/40
          transition-all duration-300
          group-hover:bg-white/45
          group-focus-within:bg-white/55
          group-focus-within:border-teal-300
          group-focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.15)]
        "
      >
        <input
          {...props}
          className="w-full bg-transparent px-4 py-3 text-gray-800 focus:outline-none"
        />
      </div>
    </div>
  );
}
