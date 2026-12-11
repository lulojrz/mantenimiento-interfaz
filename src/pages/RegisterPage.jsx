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
  UserRound,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import PublicBrand from "../components/PublicBrand.jsx";
import InlineAlert from "../components/InlineAlert.jsx";
import { crearUsuario, fetchCongregaciones } from "../services/catalogoService.js";

const INITIAL_FORM = {
  nombre: "",
  apellido: "",
  email: "",
  telefono: "",
  congregacionId: { id: "" },
  password: "",
  confirmPassword: "",
};

function getCongregationList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.congregaciones)) return payload.congregaciones;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.congregaciones)) return payload.data.congregaciones;
  return [];
}

export default function RegisterPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [congregaciones, setCongregaciones] = useState([]);
  const [loadingCongregaciones, setLoadingCongregaciones] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  useEffect(() => {
    let isMounted = true;
    fetchCongregaciones()
      .then((payload) => {
        if (isMounted) setCongregaciones(getCongregationList(payload));
      })
      .catch((loadError) => {
        if (isMounted) setCatalogError(loadError.message || "No se pudieron cargar las congregaciones.");
      })
      .finally(() => {
        if (isMounted) setLoadingCongregaciones(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (!form.congregacionId) {
      setError("Selecciona tu congregación.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      await crearUsuario({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        email: form.email.trim(),
        telefono: form.telefono.trim(),
        congregacionId: form.congregacionId,
        password: form.password,
        rol: "solicitante",
        activo: false,
      });
      setRegisteredEmail(form.email.trim());
      setForm(INITIAL_FORM);
    } catch (registrationError) {
      setError(
        registrationError instanceof TypeError
          ? "No se pudo conectar con el servidor. Inténtalo nuevamente."
          : registrationError.message || "No se pudo crear la cuenta."
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  const formError = error || catalogError || (
    !loadingCongregaciones && congregaciones.length === 0
      ? "No hay congregaciones disponibles para crear una cuenta."
      : ""
  );

  return (
    <main className="login-page">
      <section className="login-story">
        <div className="login-story-top">
          <PublicBrand />
          <Link className="back-home" to="/"><ArrowLeft size={15} /> Volver al inicio</Link>
        </div>
        <div className="login-story-copy">
          <span className="login-story-kicker"><ShieldCheck size={14} /> ACCESO PARA SOLICITANTES</span>
          <h1>Tu cuenta,<br /><span>tu seguimiento.</span></h1>
          <p>Registra tus datos para enviar gastos del salón y consultar el estado de cada reembolso.</p>
          <div className="login-story-points">
            <span><CheckCircle2 size={16} /> Alta segura</span>
            <span><ShieldCheck size={16} /> Activación por administración</span>
          </div>
        </div>
        <div className="login-story-footer">
          <span className="story-footer-mark"><Wallet size={15} /></span> Los gastos del salón, en un solo lugar.
        </div>
        <div className="login-decoration login-decoration-one" />
        <div className="login-decoration login-decoration-two" />
      </section>

      <section className="login-form-side registration-side">
        <Link className="mobile-back-home" to="/"><ArrowLeft size={15} /> Inicio</Link>
        <div className="login-card registration-card">
          <div className="login-card-heading">
            <span className="login-lock-icon"><UserRound size={20} /></span>
            <span className="login-card-kicker">NUEVA CUENTA</span>
            <h2>Crear cuenta</h2>
            <p>Completa tus datos. La administración activará tu cuenta.</p>
          </div>

          {registeredEmail ? (
            <div className="registration-success" role="status">
              <span><CheckCircle2 size={22} /></span>
              <strong>Solicitud de cuenta enviada</strong>
              <p>
                Registramos <b>{registeredEmail}</b>. Tu cuenta quedó inactiva y podrás iniciar sesión
                cuando la administración la active.
              </p>
              <Link className="button button-primary login-submit" to="/login">
                Ir a iniciar sesión <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <form className="login-form registration-form" onSubmit={handleSubmit}>
              <div className="registration-grid">
                <label className="login-field">
                  Nombre
                  <span className="login-input-wrap">
                    <UserRound size={16} />
                    <input name="nombre" autoComplete="given-name" value={form.nombre} onChange={updateField} required disabled={isSubmitting} />
                  </span>
                </label>
                <label className="login-field">
                  Apellido
                  <span className="login-input-wrap">
                    <UserRound size={16} />
                    <input name="apellido" autoComplete="family-name" value={form.apellido} onChange={updateField} required disabled={isSubmitting} />
                  </span>
                </label>
                <label className="login-field registration-wide">
                  Correo electrónico
                  <span className="login-input-wrap">
                    <Mail size={16} />
                    <input name="email" type="email" autoComplete="email" placeholder="tu@correo.com" value={form.email} onChange={updateField} required disabled={isSubmitting} />
                  </span>
                </label>
                <label className="login-field registration-wide">
                  Congregación
                  <span className="login-input-wrap registration-select-wrap">
                    <select
                      name="congregacionId"
                      value={form.congregacionId}
                      onChange={updateField}
                      required
                      disabled={isSubmitting || loadingCongregaciones || congregaciones.length === 0}
                    >
                      <option value="">
                        {loadingCongregaciones ? "Cargando congregaciones..." : "Selecciona tu congregación"}
                      </option>
                      {congregaciones
                        .filter(
                          (congregacion) =>
                            congregacion.nombre?.trim().toLowerCase() !== "todas las congregaciones"
                        )
                        .map((congregacion) => (
                          <option key={congregacion.id} value={congregacion.id}>
                            {congregacion.nombre}
                          </option>
                        ))}
                    </select>
                  </span>
                </label>
                <label className="login-field registration-wide">
                  Teléfono <span className="registration-optional">(opcional)</span>
                  <span className="login-input-wrap">
                    <input name="telefono" type="tel" autoComplete="tel" value={form.telefono} onChange={updateField} disabled={isSubmitting} />
                  </span>
                </label>
                <label className="login-field">
                  Contraseña
                  <span className="login-input-wrap">
                    <LockKeyhole size={16} />
                    <input name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={updateField} required disabled={isSubmitting} />
                    <button type="button" className="toggle-password" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>
                <label className="login-field">
                  Confirmar contraseña
                  <span className="login-input-wrap">
                    <LockKeyhole size={16} />
                    <input name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" value={form.confirmPassword} onChange={updateField} required disabled={isSubmitting} />
                    <button type="button" className="toggle-password" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>
              </div>
              {formError && <InlineAlert type="error">{formError}</InlineAlert>}
              <button
                className="button button-primary login-submit"
                type="submit"
                disabled={isSubmitting || loadingCongregaciones || congregaciones.length === 0}
              >
                {isSubmitting ? "Creando cuenta..." : "Solicitar cuenta"} <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>
        {!registeredEmail && (
          <div className="login-help">
            ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
          </div>
        )}
      </section>
    </main>
  );
}
