import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL;

if (!API_BASE_URL || !BACKEND_BASE_URL) {
  throw new Error("Missing API base URLs");
}

let authToken: string | null = null;

/**
 * Core API → /api/v1/*
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Assessment API → /assessments/*
 */
export const assessmentApi = axios.create({
  baseURL: BACKEND_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Attach token dynamically to EVERY request.
 * Belt-and-suspenders: also check localStorage if module-level token is null
 * (handles race where API call fires before AuthContext useEffect runs).
 */
const attachAuth = (config: any) => {
  let token = authToken;

  if (!token) {
    token = localStorage.getItem("access_token");
    if (token) authToken = token;
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
};

api.interceptors.request.use(attachAuth);
assessmentApi.interceptors.request.use(attachAuth);

/**
 * Handle 401 responses — clear stale token and redirect to login.
 */
const handle401 = (error: any) => {
  if (error?.response?.status === 401) {
    console.warn("[API] 401 Unauthorized — clearing token");
    authToken = null;
    localStorage.removeItem("access_token");

    // Only redirect if not already on login/landing pages
    const path = window.location.pathname;
    if (path !== "/login" && path !== "/landing" && path !== "/signup") {
      window.location.href = "/login";
    }
  }
  return Promise.reject(error);
};

api.interceptors.response.use((r) => r, handle401);
assessmentApi.interceptors.response.use((r) => r, handle401);

/**
 * Called by AuthContext
 */
export const setAuthToken = (token: string | null) => {
  authToken = token;
};
