import React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const ALERT_ICONS = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
};

export default function InlineAlert({ children, type = "info" }) {
  const Icon = ALERT_ICONS[type] || ALERT_ICONS.info;
  const isError = type === "error";

  return (
    <div
      className={`inline-alert inline-alert-${type}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <Icon size={17} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
