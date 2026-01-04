import { api } from "@/lib/api";

export const getProfile = async () => {
  const { data } = await api.get("/users/me/profile");
  return data;
};

export const updateProfile = async (payload: {
  college_name?: string;
  course_name?: string;
  course_year?: number;
}) => {
  const { data } = await api.put("/users/me/profile", payload);
  return data;
};
