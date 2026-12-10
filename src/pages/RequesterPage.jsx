import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDownLeft,
  Check,
  FileCheck2,
  FileText,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import InlineAlert from "../components/InlineAlert.jsx";
import PaginationControls from "../components/PaginationControls.jsx";
import PageHeading from "../components/PageHeading.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatDate, money, today } from "../utils/format.js";
import { fetchRubros, fetchCongregaciones } from "../services/catalogoService.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useGastos } from "../context/GastosContext.jsx";
import {
  canUseCongregation,
  getCongregationId,
  getCongregationList,
  isUserCongregation,
} from "../utils/congregation.js";

const INITIAL_FORM = {
  tipoBeneficiario: "usuario_interno",
  proveedorExterno: "",
  rubroId: "",
  congregacionId: "",
  fechaGasto: today(),
  concepto: "",
  monto: "",
  aliasTransferencia: "",
};

export default function RequesterPage({ announce }) {
  const { user } = useAuth();
  const {
    gastos,
    pagination,
    isLoading: loadingGastos,
    cargarGasto,
    fetchGastos,
    isSubmitting,
  } = useGastos();
  const requesterId = user?.id ?? user?.usuarioId;
  const [expensesPage, setExpensesPage] = useState(0);
  const myExpenses = gastos.filter((gasto) => {
    const ownerId = gasto.usuarioId ?? gasto.usuario?.id;
    return ownerId == null || String(ownerId) === String(requesterId);
  });

  const [form, setForm] = useState({ ...INITIAL_FORM, congregacionId: user?.congregacionId || "" });
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef(null);

  // Catalog data
  const [rubros, setRubros] = useState([]);
  const [congregaciones, setCongregaciones] = useState([]);
  const [loadingCongregaciones, setLoadingCongregaciones] = useState(true);

  useEffect(() => {
    if (requesterId == null) return;
    fetchGastos({ usuarioId: requesterId, page: expensesPage, size: 20 }).catch((err) => {
      if (announce) announce(err.message || "No se pudieron cargar tus gastos.", "error");
    });
  }, [announce, fetchGastos, requesterId, expensesPage]);

  // Load catalogs on mount
  useEffect(() => {
    fetchRubros()
      .then(setRubros)
      .catch(() => setRubros([]));
    fetchCongregaciones()
      .then((payload) => {
        const allowedCongregaciones = getCongregationList(payload)
          .filter((congregation) => canUseCongregation(congregation, user));
        setCongregaciones(allowedCongregaciones);
        const ownCongregation = allowedCongregaciones.find((congregation) =>
          isUserCongregation(congregation, user)
        );
        setForm((current) => {
          const currentSelectionIsAllowed = allowedCongregaciones.some(
            (congregation) => String(getCongregationId(congregation)) === String(current.congregacionId)
          );
          return {
            ...current,
            congregacionId: currentSelectionIsAllowed
              ? current.congregacionId
              : String(getCongregationId(ownCongregation) ?? ""),
          };
        });
      })
      .catch((loadError) => setError(loadError.message || "No se pudieron cargar las congregaciones."))
      .finally(() => setLoadingCongregaciones(false));
  }, []);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
    setSubmitted(false);
  };

  const handleReceipt = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      setReceipt(null);
      setError("Adjunta un comprobante en formato PDF, JPG o PNG.");
      event.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setReceipt(null);
      setError("El archivo supera el límite de 10 MB.");
      event.target.value = "";
      return;
    }
    setReceipt(file);
    setError("");
    setSubmitted(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const monto = Number(form.monto);
    if (
      !form.concepto.trim() ||
      !form.rubroId ||
      !form.congregacionId ||
      !Number.isFinite(monto) ||
      monto <= 0
    ) {
      setError("Completa todos los campos obligatorios.");
      return;
    }
    if (!congregaciones.some(
      (congregation) => String(getCongregationId(congregation)) === String(form.congregacionId)
    )) {
      setError("Solo puedes cargar gastos para tu congregación o para «Todas las congregaciones».");
      return;
    }
    if (form.tipoBeneficiario === "proveedor_externo" && !form.proveedorExterno.trim()) {
      setError("Ingresa el nombre del proveedor externo.");
      return;
    }

    setError("");
    try {
      const datosGasto = {
        tipoBeneficiario: form.tipoBeneficiario,
        congregacionId: Number(form.congregacionId),
        rubroId: Number(form.rubroId),
        fechaGasto: form.fechaGasto,
        concepto: form.concepto.trim(),
        monto: monto,
        aliasTransferencia: form.aliasTransferencia.trim() || "",
      };

      if (form.tipoBeneficiario === "proveedor_externo") {
        datosGasto.proveedorExterno = form.proveedorExterno.trim();
      }

      // Envía FormData con los campos + el archivo físico 'receipt' a /api/gastos/cargar
      await cargarGasto(datosGasto, receipt);

      // Reset form
      setForm({
        ...INITIAL_FORM,
        congregacionId: String(user?.congregacionId ?? ""),
      });
      setReceipt(null);
      setSubmitted(true);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (announce) announce("Tu gasto se envió correctamente para su revisión.");
    } catch (err) {
      setError(err.message || "Error al enviar el gasto.");
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="SOLICITUD DE REEMBOLSO"
        title="Solicitar un reembolso"
        description="Elige tu congregación o «Todas las congregaciones», y adjunta el comprobante del gasto."
      />
      {submitted && (
        <div className="submission-success" role="status">
          <span><Check size={17} /></span>
          <div><strong>Gasto enviado</strong><p>Administración revisará la información y podrás consultar el estado aquí.</p></div>
        </div>
      )}

      <div className="requester-layout">
        <section className="panel requester-form-panel">
          <div className="form-panel-heading">
            <span className="form-heading-icon"><FileText size={18} /></span>
            <div><h2>Información del gasto</h2><p>Completa los datos del gasto realizado.</p></div>
          </div>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              {/* Tipo de beneficiario */}
              <label className="form-field">
                Tipo de beneficiario <span className="required-mark">*</span>
                <select name="tipoBeneficiario" value={form.tipoBeneficiario} onChange={updateField}>
                  <option value="usuario_interno">Usuario interno (yo)</option>
                  <option value="proveedor_externo">Proveedor externo</option>
                </select>
              </label>

              {/* Proveedor externo - only if type is proveedor_externo */}
              {form.tipoBeneficiario === "proveedor_externo" && (
                <label className="form-field">
                  Proveedor externo <span className="required-mark">*</span>
                  <input
                    name="proveedorExterno"
                    value={form.proveedorExterno}
                    onChange={updateField}
                    placeholder="Ej. Ferretería del barrio"
                  />
                </label>
              )}

              {/* Congregación */}
              <label className="form-field">
                Congregación <span className="required-mark">*</span>
                <select
                  name="congregacionId"
                  value={form.congregacionId}
                  onChange={updateField}
                  disabled={loadingCongregaciones || congregaciones.length === 0}
                >
                  <option value="">{loadingCongregaciones ? "Cargando..." : "Seleccionar..."}</option>
                  {congregaciones.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </label>

              {/* Rubro */}
              <label className="form-field">
                Rubro <span className="required-mark">*</span>
                <select name="rubroId" value={form.rubroId} onChange={updateField}>
                  <option value="">Seleccionar...</option>
                  {rubros.map((r) => (
                    <option key={r.id} value={r.id}>{r.nombre}</option>
                  ))}
                </select>
              </label>

              {/* Concepto */}
              <label className="form-field full-field">
                Concepto del gasto <span className="required-mark">*</span>
                <input
                  name="concepto"
                  value={form.concepto}
                  onChange={updateField}
                  placeholder="Ej. Compra de artículos de limpieza"
                />
              </label>

              {/* Monto */}
              <label className="form-field">
                Monto <span className="required-mark">*</span>
                <div className="currency-input">
                  <span>$</span>
                  <input
                    name="monto"
                    type="number"
                    min="1"
                    step="1"
                    value={form.monto}
                    onChange={updateField}
                    placeholder="0"
                  />
                </div>
              </label>

              {/* Fecha */}
              <label className="form-field">
                Fecha del gasto <span className="required-mark">*</span>
                <input
                  name="fechaGasto"
                  type="date"
                  value={form.fechaGasto}
                  onChange={updateField}
                  max={today()}
                />
              </label>

              {/* Alias transferencia */}
              <label className="form-field full-field">
                Alias de transferencia
                <input
                  name="aliasTransferencia"
                  value={form.aliasTransferencia}
                  onChange={updateField}
                  placeholder="Ej. mi.alias.mp"
                />
              </label>

              {/* Comprobante */}
              <div className="form-field full-field">
                <span>Comprobante</span>
                <label className={`upload-box${receipt ? " has-file" : ""}`} htmlFor="receipt-file">
                  <input
                    ref={fileInputRef}
                    id="receipt-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={handleReceipt}
                  />
                  <span className="upload-icon">
                    {receipt ? <FileCheck2 size={19} /> : <Upload size={19} />}
                  </span>
                  <span className="upload-copy">
                    <strong>{receipt ? receipt.name : "Haz clic para adjuntar tu comprobante"}</strong>
                    <small>
                      {receipt
                        ? `${(receipt.size / 1024 / 1024).toFixed(2)} MB · Listo para enviar`
                        : "PDF, JPG o PNG · Máximo 10 MB"}
                    </small>
                  </span>
                  {receipt && (
                    <button
                      type="button"
                      className="remove-file"
                      aria-label="Quitar comprobante"
                      onClick={(event) => {
                        event.preventDefault();
                        setReceipt(null);
                        fileInputRef.current.value = "";
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                </label>
              </div>
            </div>
            {error && <InlineAlert type="error">{error}</InlineAlert>}
            <div className="form-footer">
              <p><ShieldCheck size={15} /> Tus datos solo serán visibles para la administración.</p>
              <button
                className="button button-primary submit-request"
                type="submit"
                disabled={isSubmitting || loadingCongregaciones || congregaciones.length === 0}
              >
                {isSubmitting ? (
                  <><Loader2 size={16} className="spinning" /> Enviando...</>
                ) : (
                  <><ArrowDownLeft size={16} /> Enviar solicitud</>
                )}
              </button>
            </div>
          </form>
        </section>

        <aside className="requester-aside">
          <div className="guide-card">
            <div className="guide-heading"><span><FileCheck2 size={17} /></span><strong>¿Cómo funciona?</strong></div>
            <ol>
              <li><i>1</i><span><strong>Carga el gasto</strong><small>Completa los datos y adjunta el comprobante.</small></span></li>
              <li><i>2</i><span><strong>Esperamos la revisión</strong><small>Administración evaluará tu solicitud.</small></span></li>
              <li><i>3</i><span><strong>Recibe tu reembolso</strong><small>Te avisaremos cuando se registre el pago.</small></span></li>
            </ol>
          </div>
          <div className="policy-card">
            <ShieldCheck size={18} />
            <div><strong>Antes de enviar</strong><p>Asegúrate de que el comprobante muestre claramente la fecha, el comercio y el importe pagado.</p></div>
          </div>
          <div className="my-requests panel" id="mis-solicitudes">
            <div className="my-requests-heading">
              <div><h2>Mis gastos</h2><p>Seguimiento de tus solicitudes</p></div>
              <span>{pagination.totalElements}</span>
            </div>
            {loadingGastos ? (
              <div className="empty-state"><Loader2 size={22} className="spinning" /><strong>Cargando...</strong></div>
            ) : myExpenses.length === 0 ? (
              <EmptyState title="Aún no tienes gastos" description="Cuando envíes uno, podrás seguir su estado aquí." />
            ) : (
              <div className="my-request-list">
                {myExpenses.map((gasto) => (
                  <article className="my-request-item" key={gasto.id}>
                    <div className="my-request-top">
                      <strong>{gasto.concepto}</strong>
                      <span>{money(gasto.monto)}</span>
                    </div>
                    <div className="my-request-bottom">
                      <span>#{gasto.id} · {formatDate(gasto.fechaGasto)}</span>
                      <StatusBadge status={gasto.estado} />
                    </div>
                    {gasto.estado === "rechazado" && gasto.motivoRechazo && (
                      <p className="my-rejection-note">{gasto.motivoRechazo}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
            {!loadingGastos && (
              <PaginationControls
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalElements={pagination.totalElements}
                onPageChange={setExpensesPage}
              />
            )}
          </div>
        </aside>
      </div>
    </>
  );
}