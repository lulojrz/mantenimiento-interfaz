import React, { createContext, useContext, useMemo, useState } from "react";
import {
  apiRequest,
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
} from "../services/apiClient.js";
import { normalizeUser } from "../utils/auth.js";

const AuthContext = createContext(null);

function readStoredUser() {
  const storedUser = localStorage.getItem(AUTH_USER_STORAGE_KEY);
  if (!storedUser) return null;

  try {
    return normalizeUser(JSON.parse(storedUser));
  } catch {
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    return null;
  }
}
function getErrorMessage(payload, fallback) {
  if (typeof payload?.message === "string" && payload.message.trim()) return payload.message;
  if (typeof payload?.mensaje === "string" && payload.mensaje.trim()) return payload.mensaje;
  if (typeof payload?.error === "string" && payload.error.trim()) return payload.error;
  return fallback;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [isLoading, setIsLoading] = useState(false);

  const login = async ({ email, password }) => {
    setIsLoading(true);
    try {
      const response = await apiRequest("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = await response.json().catch(() => null);
      console.log("Login response payload:", payload);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo iniciar sesión. Revisa tus credenciales e inténtalo nuevamente."));
      }

      if (!payload || typeof payload !== "object") {
        throw new Error("El servidor devolvió una respuesta de inicio de sesión inválida.");
      }

      const accessToken = payload.token ?? payload.accessToken ?? payload.data?.token ?? payload.data?.accessToken;
      if (typeof accessToken !== "string" || !accessToken.trim()) {
        throw new Error("La respuesta del servidor no incluye un token de acceso.");
      }

      const authenticatedUser = normalizeUser(payload);
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, accessToken);
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
      setToken(accessToken);
      setUser(authenticatedUser);
     
      return authenticatedUser;
    } finally {
      setIsLoading(false);

    }
  };

  const logout = () => {
    try {
      localStorage.clear();
    } finally {
      setToken(null);
      setUser(null);
    }
  };

  const value = useMemo(() => ({
    token,
    user,
    isLoading,
    isAuthenticated: Boolean(token && user),
    login,
    logout,
  }), [token, user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
