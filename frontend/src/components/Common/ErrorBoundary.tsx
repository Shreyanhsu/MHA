import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary] Uncaught render error:", error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    const isDev = import.meta.env.DEV;

    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-gradient-to-br from-slate-50 to-white">
        <div className="max-w-md w-full text-center">
          <p className="text-8xl font-bold text-gray-100 select-none mb-2">!</p>
          <h1 className="text-2xl font-semibold text-gray-900 mb-3">
            Something went wrong
          </h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            An unexpected error caused this page to crash. You can try again
            or go back to the dashboard.
          </p>

          {isDev && this.state.error && (
            <pre className="text-left text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-4 mb-6 overflow-auto max-h-40 whitespace-pre-wrap break-words">
              {this.state.error.message}
            </pre>
          )}

          <div className="flex gap-3 justify-center">
            <button
              onClick={this.reset}
              className="px-5 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 active:scale-95 transition-all"
            >
              Try Again
            </button>
            <button
              onClick={() => { window.location.href = "/"; }}
              className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 active:scale-95 transition-all"
            >
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
