import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const TOAST_ICONS = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
};

export default function Toast({ notice, onClose }) {
  const type = notice.type || "success";
  const Icon = TOAST_ICONS[type] || TOAST_ICONS.info;
  const isError = type === "error";

  return (
    <div
      className={`toast toast-${type}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <span className="toast-icon"><Icon size={17} aria-hidden="true" /></span>
      <span className="toast-message">{notice.message}</span>
      <button type="button" onClick={onClose} aria-label="Cerrar notificación">
        <X size={16} />
      </button>
    </div>
  );
}
