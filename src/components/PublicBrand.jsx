import React from "react";
import { Wallet } from "lucide-react";
import { Link } from "react-router-dom";

export default function PublicBrand() {
  return (
    <Link className="public-brand" to="/" aria-label="Salón del reino, inicio">
      <span className="public-brand-mark"><Wallet size={19} strokeWidth={2.3} /></span>
      <span>Salón del reino<span className="brand-dot">.</span></span>
      <span className="public-brand-divider" />
      <span className="public-brand-name">Armenia</span>
    </Link>
  );
}
