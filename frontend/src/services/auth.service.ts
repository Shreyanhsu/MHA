import { api } from "@/lib/api";

export interface SignupPayload {
  email: string;
  password: string;
  full_name: string;
  date_of_birth: string; // YYYY-MM-DD
  college_name: string;
  course_name: string;
  course_year: number;
}

export const signup = async (payload: SignupPayload) => {
  const { data } = await api.post("/auth/signup", payload);
  return data;
};

export const login = async (email: string, password: string) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // { access_token, refresh_token }
};

export const getCurrentUser = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};
