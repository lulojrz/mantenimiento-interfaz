export const API_BASE_URL = "http://localhost:8080/api";
export const AUTH_TOKEN_STORAGE_KEY = "salon_aurora_auth_token";
export const AUTH_USER_STORAGE_KEY = "salon_aurora_auth_user";

export async function apiRequest(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);

  const headers = {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  if (isFormData) {
    delete headers["Content-Type"];
  }

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
}