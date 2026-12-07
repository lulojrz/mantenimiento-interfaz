import React from "react";
import { ArrowLeft, Compass, Home, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import PublicBrand from "../components/PublicBrand.jsx";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="not-found-page">
      <header className="not-found-header"><PublicBrand /></header>
      <section className="not-found-content">
        <div className="not-found-illustration">
          <div className="not-found-orbit" />
          <span className="not-found-number">4</span>
          <span className="not-found-compass"><Compass size={39} strokeWidth={1.5} /></span>
          <span className="not-found-number">4</span>
          <span className="not-found-spark"><Search size={16} /></span>
        </div>
        <span className="not-found-kicker">PÁGINA NO ENCONTRADA</span>
        <h1>Este camino no lleva<br />a ninguna parte.</h1>
        <p>Puede que el enlace haya cambiado o que la dirección esté incompleta. Vuelve al inicio y seguimos desde ahí.</p>
        <div className="not-found-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => navigate(window.history.state?.idx > 0 ? -1 : "/")}
          >
            <ArrowLeft size={15} /> Volver atrás
          </button>
          <Link className="button button-primary" to="/">
            <Home size={15} /> Ir al inicio
          </Link>
        </div>
      </section>
      <footer className="not-found-footer">© {new Date().getFullYear()} Salón Aurora · Estamos para ayudarte.</footer>
    </main>
  );
}
