/**
 * Shared TypeScript types for the Playwright framework.
 */
export interface StudentCredentials {
  fullName: string;
  email: string;
  username: string;
  password: string;
  dateOfBirth: string;
  college: string;
  course: string;
  year: string;
}

export type SignupFailureClass =
  | "AUTH_FAILED"
  | "PROFILE_FAILED"
  | "HTTP_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "UNKNOWN"
  | null;

export interface SignupAttemptResult {
  studentNumber: number;
  fullName: string;
  email: string;
  username: string;
  httpStatus: number | null;
  requestId: string | null;
  durationMs: number;
  passed: boolean;
  failureReason: string | null;
  failureClass: SignupFailureClass;
  redirectedToLogin: boolean;
  consoleLogs: ConsoleLogEntry[];
  networkLogs: NetworkLogEntry[];
  screenshotPath?: string | null;
  traceHint?: string | null;
  videoHint?: string | null;
  responseBody?: unknown;
}

export interface SignupSuiteReport {
  generatedAt: string;
  suite: string;
  environment: string;
  baseUrl: string;
  apiUrl: string;
  totalStudents: number;
  successful: number;
  failed: number;
  averageDurationMs: number;
  fastestSignupMs: number | null;
  slowestSignupMs: number | null;
  failureBreakdown: Record<string, number>;
  requestIds: string[];
  results: SignupAttemptResult[];
}

export interface ConsoleLogEntry {
  type: string;
  text: string;
  timestamp: string;
  location?: string;
}

export interface NetworkLogEntry {
  method: string;
  url: string;
  status?: number;
  resourceType: string;
  timestamp: string;
  requestHeaders?: Record<string, string>;
  failure?: string;
}
