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

const MONTHLY_STATES = ["pendiente", "aprobado", "rechazado", "pagado"];

export default function StatisticsPage() {
  const [statistics, setStatistics] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDates, setAppliedDates] = useState({ from: "", to: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (appliedDates.from) params.set("fechaDesde", appliedDates.from);
    if (appliedDates.to) params.set("fechaHasta", appliedDates.to);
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
  }, [appliedDates]);

  const monthlyData = useMemo(() => (statistics?.meses ?? []).slice(-12), [statistics]);
  const maxAmount = Math.max(1, ...monthlyData.map((item) =>
    Number(item.monto ?? 0)
  ));
  const stateData = statistics?.estados ?? [];

  return (
    <>
      <PageHeading
        eyebrow="ANÁLISIS"
        title="Estadísticas"
        description="Consulta los montos y el estado de las solicitudes mes a mes dentro de tu alcance."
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
        <button
          type="button"
          className="button button-primary"
          onClick={() => setAppliedDates({ from: dateFrom, to: dateTo })}
          disabled={
            loading ||
            (dateFrom && dateTo && dateFrom > dateTo) ||
            (appliedDates.from === dateFrom && appliedDates.to === dateTo)
          }
        >
          Aplicar filtros
        </button>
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
                <div><h2>Estados por mes</h2><p>Solicitudes por revisar, aprobadas, rechazadas y pagadas</p></div>
              </div>
              {monthlyData.length ? (
                <>
                  <div className="monthly-state-legend">
                    {MONTHLY_STATES.map((state) => (
                      <span key={state}>
                        <i style={{ backgroundColor: STATE_COLORS[state] }} />
                        {STATE_LABELS[state]}
                      </span>
                    ))}
                  </div>
                  <div className="monthly-chart" role="img" aria-label="Monto mensual apilado por estado">
                    {monthlyData.map((month) => {
                      const amount = Number(month.monto ?? 0);
                      const label = new Intl.DateTimeFormat("es", { month: "short", year: "2-digit" })
                        .format(new Date(`${month.mes}-01T12:00:00`));
                      const monthlyStates = month.estados ?? [];
                      return (
                        <div className="monthly-bar-column" key={month.mes}>
                          <span className="monthly-bar-value">{money(amount)}</span>
                          <div className="monthly-bar-track" title={`${label}: ${money(amount)} · ${month.cantidad} gastos`}>
                            {MONTHLY_STATES.map((state) => {
                              const stateValue = monthlyStates.find((item) => item.estado === state);
                              const stateAmount = Number(stateValue?.monto ?? 0);
                              if (stateAmount <= 0) return null;
                              return (
                                <span
                                  className="monthly-bar-segment"
                                  key={state}
                                  title={`${STATE_LABELS[state]}: ${stateValue.cantidad} · ${money(stateAmount)}`}
                                  style={{
                                    height: `${(stateAmount / maxAmount) * 100}%`,
                                    backgroundColor: STATE_COLORS[state],
                                  }}
                                />
                              );
                            })}
                          </div>
                          <small>{label}</small>
                        </div>
                      );
                    })}
                  </div>
                  <div className="monthly-breakdown" role="table" aria-label="Detalle mensual por estado">
                    <div className="monthly-breakdown-row monthly-breakdown-header" role="row">
                      <strong role="columnheader">Mes</strong>
                      {MONTHLY_STATES.map((state) => (
                        <strong role="columnheader" key={state}>{STATE_LABELS[state]}</strong>
                      ))}
                    </div>
                    {monthlyData.map((month) => {
                      const label = new Intl.DateTimeFormat("es", { month: "short", year: "numeric" })
                        .format(new Date(`${month.mes}-01T12:00:00`));
                      return (
                        <div className="monthly-breakdown-row" role="row" key={month.mes}>
                          <strong role="rowheader">{label}</strong>
                          {MONTHLY_STATES.map((state) => {
                            const value = month.estados?.find((item) => item.estado === state);
                            return (
                              <span role="cell" key={state}>
                                <strong>{value?.cantidad ?? 0}</strong>
                                <small>{money(Number(value?.monto ?? 0))}</small>
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </>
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
