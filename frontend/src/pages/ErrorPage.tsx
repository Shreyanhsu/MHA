import { useNavigate } from "react-router-dom";

interface ErrorPageProps {
  message?: string;
  error?: Error | string | null;
  onRetry?: () => void;
}

export default function ErrorPage({ message, error, onRetry }: ErrorPageProps = {}) {
  const navigate = useNavigate();
  const isDev = import.meta.env.DEV;
  const errorDetail = typeof error === "string" ? error : error?.message;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <p className="text-8xl font-bold text-gray-100 select-none mb-2">500</p>

        <h1 className="text-2xl font-semibold text-gray-900 mb-3">
          {message ?? "Something went wrong"}
        </h1>

        <p className="text-gray-500 mb-8 leading-relaxed">
          We couldn't load this page. Please try again or return to the dashboard.
        </p>

        {isDev && errorDetail && (
          <pre className="text-left text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-4 mb-6 overflow-auto max-h-40 whitespace-pre-wrap break-words">
            {errorDetail}
          </pre>
        )}

        <div className="flex gap-3 justify-center">
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 active:scale-95 transition-all"
            >
              Try Again
            </button>
          )}
          <button
            onClick={() => navigate("/")}
            className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 active:scale-95 transition-all"
          >
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}
