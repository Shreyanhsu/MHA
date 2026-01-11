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
 * Attach token dynamically to EVERY request
 */
const attachAuth = (config: any) => {
  if (!authToken) {
    console.warn("[API] Missing auth token");
    return config;
  }

  config.headers.Authorization = `Bearer ${authToken}`;
  return config;
};

api.interceptors.request.use(attachAuth);
assessmentApi.interceptors.request.use(attachAuth);

/**
 * Called by AuthContext
 */
export const setAuthToken = (token: string | null) => {
  authToken = token;
};
