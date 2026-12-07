import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ requiredRole }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (requiredRole === "admin" && !isAdministrator(user.rol)) {
    return <Navigate to={canManageExpenses(user.rol) ? "/admin" : "/solicitante"} replace />;
  }
  if (requiredRole === "expense-manager" && !canManageExpenses(user.rol)) {
    return <Navigate to="/solicitante" replace />;
  }
  return <Outlet />;
}

function normalizeRole(role) {
  const roleName = typeof role === "string"
    ? role
    : role?.nombre ?? role?.name ?? role?.authority ?? "";
  return roleName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function isAdministrator(role) {
  return normalizeRole(role).includes("admin");
}

export function isAuditor(role) {
  return normalizeRole(role).includes("auditor");
}

export function isCongregationTreasurer(role) {
  const normalizedRole = normalizeRole(role);
  return normalizedRole.includes("tesorero") && normalizedRole.includes("congregacion");
}

export function canManageExpenses(role) {
  return isAdministrator(role) || isAuditor(role) || isCongregationTreasurer(role);
}
