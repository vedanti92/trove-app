import { apiRequest } from "./api";

export async function getCurrentUser(token) {
  return apiRequest("/auth/me", {}, token);
}

export async function registerUser(userData) {
  return apiRequest("/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });
}

export async function loginUser(userData) {
  return apiRequest("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });
}
