import React from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  ShieldCheck,
  Sparkles,
  Upload,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import PublicBrand from "../components/PublicBrand.jsx";

export default function WelcomePage() {
  return (
    <main className="public-page welcome-page">
      <header className="public-header">
        <PublicBrand />
        <nav className="public-nav" aria-label="Navegación">
          <a href="#como-funciona">Cómo funciona</a>
        </nav>
        <div className="public-header-actions">
          <span>¿Ya tienes una cuenta?</span>
          <Link className="button button-secondary public-login-link" to="/login">
            Iniciar sesión <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      <section className="welcome-hero">
        <div className="hero-copy">
          <div className="hero-eyebrow"><Sparkles size={14} /> GASTOS DEL SALÓN en un solo lugar</div>
         <h1>Un espacio para gestionar gastos </h1>
          <p className="hero-description">
            Un espacio sencillo para registrar los gastos del Salón del reino, hacer seguimiento de los
            reembolsos y mantener todo en orden.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary hero-primary" to="/registro">
              Crear cuenta <ArrowRight size={17} />
            </Link>
            <a className="hero-secondary" href="#como-funciona">
              <span className="play-icon">↓</span> Conoce cómo funciona
            </a>
          </div>
          <div className="hero-reassurance">
            <span><Check size={13} /></span> Tus solicitudes, comprobantes y estados en un solo lugar.
          </div>
        </div>

        <div className="hero-visual" aria-label="Vista previa del seguimiento de reembolsos">
          <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
          <div className="visual-spark spark-one">✦</div><div className="visual-spark spark-two">✳</div>
          <div className="visual-window">
            <div className="visual-window-top">
              <span className="visual-dots"><i /><i /><i /></span>
              <span>Mis reembolsos</span>
              <span className="visual-user">LC</span>
            </div>
            <div className="visual-window-content">
              <span className="visual-kicker">HOLA, LUCÍA 👋</span>
              <h2>Todo en orden.</h2>
              <div className="visual-balance">
                <div><span>Solicitudes este mes</span><strong>03</strong></div>
                <div className="visual-balance-icon"><FileCheck2 size={19} /></div>
              </div>
              <div className="visual-request">
                <span className="visual-receipt-icon"><FileText size={17} /></span>
                <div><strong>Productos de limpieza</strong><small>Enviado hoy · $32.750</small></div>
                <span className="visual-pending"><i /> En revisión</span>
              </div>
              <div className="visual-request visual-request-light">
                <span className="visual-receipt-icon green-receipt"><CheckCircle2 size={17} /></span>
                <div><strong>Arreglo de canilla</strong><small>11 jun · $26.500</small></div>
                <span className="visual-paid">Reembolsado</span>
              </div>
              <div className="visual-progress-caption">
                <span>Tu historial, siempre disponible</span><span>02 / 03</span>
              </div>
              <div className="visual-progress"><i /></div>
            </div>
          </div>
          <div className="floating-note">
            <span className="floating-check"><Check size={15} /></span>
            <span><strong>¡Solicitud recibida!</strong><small>Te avisaremos cuando haya novedades</small></span>
          </div>
          <div className="floating-shield"><ShieldCheck size={19} /></div>
        </div>
      </section>

      <section className="welcome-features" id="beneficios">
        <div className="feature-intro">
          <span>HECHO PARA TODOS</span>
          <h2>Menos vueltas.<br />Más claridad.</h2>
          <p>Un proceso transparente, desde que haces un gasto hasta que recibes tu reembolso.</p>
        </div>
        <div className="feature-card" id="como-funciona">
          <span className="feature-icon feature-purple"><Upload size={19} /></span>
          <h3>Envía en minutos</h3>
          <p>Comparte los detalles y el comprobante desde un solo lugar, estés donde estés.</p>
        </div>
        <div className="feature-card">
          <span className="feature-icon feature-green"><Clock3 size={19} /></span>
          <h3>Sigue cada paso</h3>
          <p>Consulta si tu solicitud está en revisión, fue aprobada o ya se reembolsó.</p>
        </div>
        <div className="feature-card">
          <span className="feature-icon feature-peach"><UsersRound size={19} /></span>
          <h3>Todo el equipo conectado</h3>
          <p>Solicitantes y administración comparten la misma información actualizada.</p>
        </div>
      </section>

      <footer className="public-footer">
        <PublicBrand />
        <span>Una forma más clara de cuidar lo que compartimos.</span>
        <span>© {new Date().getFullYear()} Salón Armenia</span>
      </footer>
    </main>
  );
}
