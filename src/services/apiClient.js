const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const defaultApiUrl = import.meta.env.DEV ? "http://localhost:8080/api" : "";
export const API_BASE_URL = (configuredApiUrl || defaultApiUrl).replace(/\/+$/, "");
export const AUTH_TOKEN_STORAGE_KEY = "salon_aurora_auth_token";
export const AUTH_USER_STORAGE_KEY = "salon_aurora_auth_user";

export async function apiRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("La API no está configurada. Define la variable VITE_API_BASE_URL en Netlify.");
  }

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