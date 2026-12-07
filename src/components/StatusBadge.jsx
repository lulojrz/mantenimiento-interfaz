import React from "react";
import { Check, Clock3, HandCoins, X, ShieldCheck } from "lucide-react";
import { statusLabels } from "../utils/format.js";

// Maps both backend status (pendiente, aprobado, rechazado, pagado)
// and legacy frontend status (pending, approved, rejected, reimbursed)
const iconMap = {
  pendiente: Clock3,
  aprobado: Check,
  rechazado: X,
  pagado: HandCoins,
  pending: Clock3,
  approved: Check,
  rejected: X,
  reimbursed: HandCoins,
};

// Map backend statuses to CSS classes
const cssClassMap = {
  pendiente: "status-pending",
  aprobado: "status-approved",
  rechazado: "status-rejected",
  pagado: "status-reimbursed",
  pending: "status-pending",
  approved: "status-approved",
  rejected: "status-rejected",
  reimbursed: "status-reimbursed",
};

export default function StatusBadge({ status }) {
  const Icon = iconMap[status] || ShieldCheck;
  const cssClass = cssClassMap[status] || "status-pending";
  const label = statusLabels[status] || status || "Desconocido";

  return (
    <span className={`workflow-status ${cssClass}`}>
      <Icon size={13} />
      {label}
    </span>
  );
}
