import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import PublicBrand from "../components/PublicBrand.jsx";
import InlineAlert from "../components/InlineAlert.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { canManageExpenses } from "../routes/ProtectedRoute.jsx";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading, user } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate(canManageExpenses(user.rol) ? "/admin" : "/solicitante", { replace: true });
    }
  }, [isAuthenticated, navigate, user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      setError("Ingresa un correo válido y tu contraseña.");
      return;
    }

    setError("");
    try {
      const authenticatedUser = await login({ email: email.trim(), password });
      navigate(canManageExpenses(authenticatedUser.rol) ? "/admin" : "/solicitante", { replace: true });
    } catch (loginError) {
      const message = loginError instanceof TypeError
        ? "No se pudo conectar con el servidor. Verifica que el servicio de autenticación esté disponible."
        : loginError instanceof Error
          ? loginError.message
          : "No se pudo iniciar sesión. Inténtalo nuevamente.";
      setError(message);
    }
  };

  return (
    <main className="login-page">
      <section className="login-story">
        <div className="login-story-top">
          <PublicBrand />
          <Link className="back-home" to="/"><ArrowLeft size={15} /> Volver al inicio</Link>
        </div>
        <div className="login-story-copy">
          <span className="login-story-kicker"><Sparkles size={14} /> SALÓN ARMENIA</span>
          <h1>Qué bueno<br />tenerte <span>de vuelta.</span></h1>
          <p>Entra para enviar tus gastos, revisar tus solicitudes y estar al tanto de cada reembolso.</p>
          <div className="login-story-points">
            <span><CheckCircle2 size={16} /> Seguimiento claro</span>
            <span><ShieldCheck size={16} /> Información cuidada</span>
          </div>
        </div>
        <div className="login-story-footer">
          <span className="story-footer-mark"><Wallet size={15} /></span> Los gastos del salón, en un solo lugar.
        </div>
        <div className="login-decoration login-decoration-one" />
        <div className="login-decoration login-decoration-two" />
      </section>

      <section className="login-form-side">
        <Link className="mobile-back-home" to="/"><ArrowLeft size={15} /> Inicio</Link>
        <div className="login-card">
          <div className="login-card-heading">
            <span className="login-lock-icon"><LockKeyhole size={20} /></span>
            <span className="login-card-kicker">ACCESO SEGURO</span>
            <h2>Iniciar sesión</h2>
            <p>Ingresa tus datos para continuar.</p>
          </div>
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label className="login-field">
              Correo electrónico
              <span className="login-input-wrap">
                <Mail size={16} />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setError(""); }}
                  disabled={isLoading}
                />
              </span>
            </label>
            <label className="login-field">
              Contraseña
              <span className="login-input-wrap">
                <LockKeyhole size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setError(""); }}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>
            <button
              type="button"
              className="forgot-password"
              onClick={() => setError("Contacta a la administración del salón para recuperar tu acceso.")}
              disabled={isLoading}
            >
              ¿Olvidaste tu contraseña?
            </button>
            {error && <InlineAlert type="error">{error}</InlineAlert>}
            <button className="button button-primary login-submit" type="submit" disabled={isLoading}>
              {isLoading ? "Ingresando..." : "Continuar"} <ArrowRight size={16} />
            </button>
          </form>
         
          <p className="demo-disclaimer">Usa el correo y la contraseña de tu cuenta del salón.</p>
        </div>
        <div className="login-help">
          ¿Necesitas una cuenta? <Link to="/registro">Crear cuenta</Link>
        </div>
      </section>
    </main>
  );
}
