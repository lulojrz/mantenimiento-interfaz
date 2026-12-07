import React from "react";
import { Search } from "lucide-react";

export default function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <Search size={22} />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}
