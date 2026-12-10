import React, { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChartNoAxesCombined, Clock3, HandCoins, Loader2 } from "lucide-react";
import PageHeading from "../components/PageHeading.jsx";
import InlineAlert from "../components/InlineAlert.jsx";
import { apiRequest } from "../services/apiClient.js";
import { money, today } from "../utils/format.js";

const STATE_LABELS = {
  pendiente: "Pendientes",
  aprobado: "Aprobados",
  pagado: "Pagados",
  rechazado: "Rechazados",
};

const STATE_COLORS = {
  pendiente: "#dda04f",
  aprobado: "#7766df",
  pagado: "#4ca486",
  rechazado: "#d27670",
};

export default function StatisticsPage() {
  const [statistics, setStatistics] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (dateFrom) params.set("fechaDesde", dateFrom);
    if (dateTo) params.set("fechaHasta", dateTo);
    setLoading(true);
    setError("");

    apiRequest(`/gastos/estadisticas${params.toString() ? `?${params}` : ""}`)
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.mensaje || "No se pudieron cargar las estadísticas.");
        if (active) setStatistics(payload);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "No se pudieron cargar las estadísticas.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [dateFrom, dateTo]);

  const monthlyData = useMemo(() => (statistics?.meses ?? []).slice(-12), [statistics]);
  const maxAmount = Math.max(1, ...monthlyData.map((item) => Number(item.monto ?? 0)));
  const stateData = statistics?.estados ?? [];

  return (
    <>
      <PageHeading
        eyebrow="ANÁLISIS"
        title="Estadísticas"
        description="Resumen de gastos y evolución mensual dentro del alcance de tu congregación."
      />

      <section className="statistics-toolbar panel">
        <div>
          <CalendarDays size={17} />
          <strong>Período</strong>
        </div>
        <label>
          Desde
          <input type="date" value={dateFrom} max={dateTo || today()} onChange={(event) => setDateFrom(event.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={dateTo} min={dateFrom || undefined} max={today()} onChange={(event) => setDateTo(event.target.value)} />
        </label>
      </section>

      {error && <InlineAlert type="error">{error}</InlineAlert>}
      {loading ? (
        <div className="empty-state panel"><Loader2 size={22} className="spinning" /><strong>Cargando estadísticas...</strong></div>
      ) : statistics && (
        <>
          <section className="statistics-summary">
            <article className="statistics-total panel">
              <span className="statistics-icon"><HandCoins size={19} /></span>
              <div><small>Monto total</small><strong>{money(Number(statistics.totalMonto ?? 0))}</strong></div>
            </article>
            <article className="statistics-total panel">
              <span className="statistics-icon blue"><ChartNoAxesCombined size={19} /></span>
              <div><small>Gastos registrados</small><strong>{statistics.totalGastos ?? 0}</strong></div>
            </article>
            <article className="statistics-total panel">
              <span className="statistics-icon amber"><Clock3 size={19} /></span>
              <div><small>Por revisar</small><strong>{stateData.find((state) => state.estado === "pendiente")?.cantidad ?? 0}</strong></div>
            </article>
          </section>

          <section className="statistics-grid">
            <article className="panel statistics-panel">
              <div className="statistics-panel-heading">
                <div><h2>Gastos por estado</h2><p>Cantidad y monto acumulado</p></div>
              </div>
              {stateData.length ? (
                <div className="statistics-state-list">
                  {stateData.map((state) => (
                    <div className="statistics-state-row" key={state.estado}>
                      <span className="statistics-state-dot" style={{ backgroundColor: STATE_COLORS[state.estado] || "#8b8798" }} />
                      <span className="statistics-state-name">{STATE_LABELS[state.estado] || state.estado}</span>
                      <strong>{state.cantidad}</strong>
                      <span>{money(Number(state.monto ?? 0))}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="statistics-empty">No hay gastos para el período seleccionado.</p>
              )}
            </article>

            <article className="panel statistics-panel monthly-panel">
              <div className="statistics-panel-heading">
                <div><h2>Evolución mensual</h2><p>Monto total por mes · últimos 12 meses disponibles</p></div>
              </div>
              {monthlyData.length ? (
                <div className="monthly-chart" role="img" aria-label="Gráfico de montos mensuales">
                  {monthlyData.map((month) => {
                    const amount = Number(month.monto ?? 0);
                    const label = new Intl.DateTimeFormat("es", { month: "short", year: "2-digit" })
                      .format(new Date(`${month.mes}-01T12:00:00`));
                    return (
                      <div className="monthly-bar-column" key={month.mes} title={`${label}: ${money(amount)} · ${month.cantidad} gastos`}>
                        <span className="monthly-bar-value">{money(amount)}</span>
                        <div className="monthly-bar-track">
                          <span style={{ height: `${Math.max(3, (amount / maxAmount) * 100)}%` }} />
                        </div>
                        <small>{label}</small>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="statistics-empty">No hay datos mensuales para el período seleccionado.</p>
              )}
            </article>
          </section>
        </>
      )}
    </>
  );
}
