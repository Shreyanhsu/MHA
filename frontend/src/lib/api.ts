import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL;

if (!API_BASE_URL || !BACKEND_BASE_URL) {
  throw new Error(
    "Missing VITE_API_BASE_URL or VITE_BACKEND_BASE_URL in environment"
  );
}

/**
 * Core API (auth, users, etc.)
 * → http://127.0.0.1:8000/api/v1
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Assessment API
 * → http://127.0.0.1:8000
 */
export const assessmentApi = axios.create({
  baseURL: BACKEND_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Token setter (called by AuthContext)
 */
export const setAuthToken = (token: string | null) => {
  if (token) {
    const authHeader = `Bearer ${token}`;
    api.defaults.headers.common.Authorization = authHeader;
    assessmentApi.defaults.headers.common.Authorization = authHeader;
  } else {
    delete api.defaults.headers.common.Authorization;
    delete assessmentApi.defaults.headers.common.Authorization;
  }
};
