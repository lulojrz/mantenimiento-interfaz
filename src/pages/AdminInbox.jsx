import React, { useEffect, useMemo, useState } from "react";
import {
  Ban,
  Calendar,
  Check,
  Clock3,
  Download,
  ExternalLink,
  FileCheck2,
  FileDown,
  HandCoins,
  Loader2,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import PageHeading from "../components/PageHeading.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatDate, formatDateTime, money, today } from "../utils/format.js";
import { useGastos } from "../context/GastosContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { isCongregationTreasurer } from "../routes/ProtectedRoute.jsx";

const FILTER_TABS = [
  { key: "all", label: "Todas" },
  { key: "pendiente", label: "Pendientes" },
  { key: "aprobado", label: "Aprobadas" },
  { key: "pagado", label: "Pagadas" },
  { key: "rechazado", label: "Rechazadas" },
];

export default function AdminInbox({ announce }) {
  const { user } = useAuth();
  const {
    gastos,
    isLoading,
    fetchGastos,
    aprobarGasto,
    rechazarGasto,
    pagarGasto,
  } = useGastos();

  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState("");

  // Filtro de período (se envía directo al backend para aprovechar los índices de MySQL)
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  useEffect(() => {
    fetchGastos({ fechaDesde, fechaHasta }).catch((err) => {
      if (announce) announce(err.message || "Error al cargar los gastos.");
    });
  }, [fetchGastos, fechaDesde, fechaHasta, announce]);

  // Filtro local rápido por pestaña de estado y buscador de texto
  const filteredGastos = useMemo(() => {
    return gastos.filter((g) => {
      if (activeFilter !== "all" && g.estado !== activeFilter) return false;

      if (query) {
        const searchText = [
          g.concepto,
          g.beneficiarioNombre,
          g.rubroNombre,
          g.congregacionNombre,
          String(g.id),
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("es");

        if (!searchText.includes(query.toLocaleLowerCase("es"))) return false;
      }

      return true;
    });
  }, [gastos, activeFilter, query]);

  // Estadísticas sobre los gastos del período cargado
  const stats = useMemo(() => {
    const pendientes = gastos.filter((g) => g.estado === "pendiente");
    const aprobados = gastos.filter((g) => g.estado === "aprobado");
    const pagados = gastos.filter((g) => g.estado === "pagado");
    const rechazados = gastos.filter((g) => g.estado === "rechazado");

    return {
      pendientes: {
        count: pendientes.length,
        total: pendientes.reduce((s, g) => s + g.monto, 0),
      },
      aprobados: {
        count: aprobados.length,
        total: aprobados.reduce((s, g) => s + g.monto, 0),
      },
      pagados: {
        count: pagados.length,
        total: pagados.reduce((s, g) => s + g.monto, 0),
      },
      rechazados: { count: rechazados.length },
      total: gastos.reduce((s, g) => s + g.monto, 0),
    };
  }, [gastos]);

  // Acciones conectadas al JWT (ya no requieren enviar user.id por parámetro)
  const handleAprobar = async (id) => {
    setActionLoading(id);
    try {
      await aprobarGasto(id);
      if (announce) announce("Gasto aprobado correctamente.");
    } catch (err) {
      if (announce) announce(err.message || "Error al aprobar.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRechazar = async () => {
    if (!rejectModal || !motivoRechazo.trim()) return;
    setActionLoading(rejectModal.id);
    try {
      await rechazarGasto(rejectModal.id, motivoRechazo.trim());
      if (announce) announce("Gasto rechazado.");
      setRejectModal(null);
      setMotivoRechazo("");
    } catch (err) {
      if (announce) announce(err.message || "Error al rechazar.");
    } finally {
      setActionLoading(null);
    }
  };

  const handlePagar = async (id) => {
    setActionLoading(id);
    try {
      await pagarGasto(id);
      if (announce) announce("Pago registrado correctamente.");
    } catch (err) {
      if (announce) announce(err.message || "Error al registrar el pago.");
    } finally {
      setActionLoading(null);
    }
  };

  // Exportar CSV con trazabilidad completa
  const generateReport = () => {
    const rows = [
      [
        "ID",
        "Concepto",
        "Beneficiario",
        "Rubro",
        "Congregación",
        "Fecha",
        "Monto",
        "Estado",
        "Autorizado Por",
        "Pagado Por",
        "Motivo Rechazo",
        "Fecha Pago",
      ],
    ];

    filteredGastos.forEach((g) => {
      rows.push([
        g.id,
        `"${(g.concepto || "").replace(/"/g, '""')}"`,
        `"${(g.beneficiarioNombre || "").replace(/"/g, '""')}"`,
        `"${(g.rubroNombre || "").replace(/"/g, '""')}"`,
        `"${(g.congregacionNombre || "").replace(/"/g, '""')}"`,
        g.fechaGasto || "",
        g.monto,
        g.estado,
        `"${(g.autorizadoPorNombre || "").replace(/"/g, '""')}"`,
        `"${(g.pagadoPorNombre || "").replace(/"/g, '""')}"`,
        `"${(g.motivoRechazo || "").replace(/"/g, '""')}"`,
        g.fechaPago || "",
      ]);
    });

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-gastos-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    if (announce) announce("Reporte descargado.");
  };

  const generatePdfReport = async () => {
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(43, 40, 67);
      doc.text("Reporte de gastos", 14, 17);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(110, 108, 128);
      doc.text(`Generado: ${formatDate(today())}`, 14, 23);
      const filters = [
        activeFilter !== "all" ? `Estado: ${FILTER_TABS.find((tab) => tab.key === activeFilter)?.label || activeFilter}` : "",
        fechaDesde ? `Desde: ${formatDate(fechaDesde)}` : "",
        fechaHasta ? `Hasta: ${formatDate(fechaHasta)}` : "",
        query.trim() ? `Búsqueda: ${query.trim().slice(0, 40)}` : "",
      ].filter(Boolean);
      if (filters.length) doc.text(filters.join("  ·  "), 14, 29);

      const reportTotal = filteredGastos.reduce((sum, gasto) => sum + gasto.monto, 0);
      const average = filteredGastos.length ? reportTotal / filteredGastos.length : 0;
      const summaryCards = [
        { label: "Gastos incluidos", value: String(filteredGastos.length), color: [240, 237, 255], text: [103, 87, 190] },
        { label: "Monto total", value: money(reportTotal), color: [234, 247, 241], text: [57, 137, 108] },
        { label: "Promedio por gasto", value: money(average), color: [234, 245, 251], text: [65, 137, 177] },
        { label: "Pendientes", value: String(filteredGastos.filter((gasto) => gasto.estado === "pendiente").length), color: [255, 244, 229], text: [194, 132, 57] },
      ];
      const cardWidth = 64;
      summaryCards.forEach((card, index) => {
        const x = 14 + index * 67;
        doc.setFillColor(...card.color);
        doc.roundedRect(x, 36, cardWidth, 27, 2, 2, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(105, 103, 122);
        doc.text(card.label, x + 4, 44);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(card.value.length > 16 ? 10 : 13);
        doc.setTextColor(...card.text);
        doc.text(card.value, x + 4, 56);
      });

      const stateRows = [
        { label: "Pendientes", key: "pendiente", color: [224, 159, 81] },
        { label: "Aprobados", key: "aprobado", color: [122, 105, 224] },
        { label: "Pagados", key: "pagado", color: [82, 174, 139] },
        { label: "Rechazados", key: "rechazado", color: [212, 119, 112] },
      ].map((state) => ({
        ...state,
        count: filteredGastos.filter((gasto) => gasto.estado === state.key).length,
        amount: filteredGastos
          .filter((gasto) => gasto.estado === state.key)
          .reduce((sum, gasto) => sum + gasto.monto, 0),
      }));
      const categoryRows = [...filteredGastos.reduce((categories, gasto) => {
        const name = gasto.rubroNombre || "Sin rubro";
        const current = categories.get(name) || { name, amount: 0, count: 0 };
        current.amount += gasto.monto;
        current.count += 1;
        categories.set(name, current);
        return categories;
      }, new Map()).values()]
        .sort((left, right) => right.amount - left.amount)
        .slice(0, 5);

      const drawChartPanel = (x, title) => {
        doc.setDrawColor(230, 228, 238);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(x, 71, 132, 111, 2, 2, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(55, 53, 74);
        doc.text(title, x + 6, 80);
      };

      drawChartPanel(14, "Gastos por estado");
      const maxStateCount = Math.max(1, ...stateRows.map((state) => state.count));
      stateRows.forEach((state, index) => {
        const y = 94 + index * 19;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(90, 88, 108);
        doc.text(state.label, 20, y + 3);
        doc.setFillColor(244, 243, 248);
        doc.roundedRect(48, y - 2, 62, 7, 1.5, 1.5, "F");
        if (state.count > 0) {
          doc.setFillColor(...state.color);
          doc.roundedRect(48, y - 2, Math.max(2, 62 * state.count / maxStateCount), 7, 1.5, 1.5, "F");
        }
        doc.setFont("helvetica", "bold");
        doc.setTextColor(72, 70, 91);
        doc.text(`${state.count} · ${money(state.amount)}`, 114, y + 3);
      });

      drawChartPanel(151, "Gastos por rubro · principales 5");
      if (categoryRows.length === 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(140, 138, 155);
        doc.text("No hay datos para mostrar.", 157, 101);
      } else {
        const maxCategoryAmount = Math.max(1, ...categoryRows.map((category) => category.amount));
        categoryRows.forEach((category, index) => {
          const y = 93 + index * 16;
          const name = doc.splitTextToSize(category.name, 37)[0];
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(90, 88, 108);
          doc.text(name, 157, y + 2);
          doc.setFillColor(244, 243, 248);
          doc.roundedRect(196, y - 3, 44, 5, 1, 1, "F");
          doc.setFillColor(119, 103, 221);
          doc.roundedRect(196, y - 3, Math.max(2, 44 * category.amount / maxCategoryAmount), 5, 1, 1, "F");
          doc.setFont("helvetica", "bold");
          doc.setTextColor(72, 70, 91);
          doc.text(money(category.amount), 244, y + 2);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(140, 138, 155);
          doc.text(`${category.count} gasto(s)`, 244, y + 7);
        });
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(130, 128, 145);
      doc.text(`Página 1 · Reporte generado el ${formatDate(today())}`, 14, 202);
      doc.addPage();

      const headers = [
        "ID",
        "Concepto",
        "Beneficiario",
        "Rubro",
        "Congregación",
        "Fecha",
        "Monto",
        "Estado",
        "Autorizado por",
        "Pagado por",
        "Motivo rechazo",
        "Fecha pago",
      ];
      const rows = filteredGastos.map((gasto) => [
        String(gasto.id ?? ""),
        gasto.concepto || "—",
        gasto.beneficiarioNombre || "—",
        gasto.rubroNombre || "—",
        gasto.congregacionNombre || "—",
        formatDate(gasto.fechaGasto),
        money(gasto.monto),
        gasto.estado || "—",
        gasto.autorizadoPorNombre || "—",
        gasto.pagadoPorNombre || "—",
        gasto.motivoRechazo || "—",
        formatDate(gasto.fechaPago),
      ]);

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 16,
        margin: { left: 10, right: 10, top: 16, bottom: 14 },
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 6.5,
          cellPadding: 2,
          overflow: "linebreak",
          textColor: [65, 64, 83],
          lineColor: [230, 228, 238],
          lineWidth: 0.15,
        },
        headStyles: {
          fillColor: [105, 89, 211],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [248, 247, 252] },
        didDrawPage: (data) => {
          doc.setFontSize(8);
          doc.setTextColor(130, 128, 145);
          doc.text(
            `Gastos: ${filteredGastos.length}  ·  Total: ${money(reportTotal)}`,
            10,
            doc.internal.pageSize.getHeight() - 7
          );
          doc.text(
            `Página ${data.pageNumber + 1}`,
            doc.internal.pageSize.getWidth() - 10,
            doc.internal.pageSize.getHeight() - 7,
            { align: "right" }
          );
        },
      });

      doc.save(`reporte-gastos-${today()}.pdf`);
      if (announce) announce("Reporte PDF descargado.");
    } catch (error) {
      if (announce) announce(error.message || "No se pudo generar el reporte PDF.");
    }
  };

  const pendingTotal = stats.pendientes.count;
  const isTreasurer = isCongregationTreasurer(user?.rol);
  const isAllCongregationsManager = !isTreasurer;

  return (
    <>
      <PageHeading
        eyebrow="GESTIÓN DE GASTOS"
        title="Bandeja de gastos"
        description={isTreasurer
          ? `Administra los gastos de ${user.congregacion} y los compartidos de todas las congregaciones.`
          : isAllCongregationsManager
            ? "Administra los gastos de tu congregación y los compartidos de todas las congregaciones."
            : "Revisa, aprueba, rechaza y registra pagos de los gastos del equipo."}
      />

      <section className="admin-welcome">
        <div className="welcome-icon"><UsersRound size={20} /></div>
        <div className="welcome-copy">
          <strong>
            Hola, {user?.nombre}. Tienes {pendingTotal} {pendingTotal === 1 ? "gasto" : "gastos"} por revisar.
          </strong>
          <p>
            {isTreasurer
              ? `Se muestran solicitudes de ${user.congregacion} y de la categoría compartida.`
              : isAllCongregationsManager
                ? `Se muestran solicitudes de ${user.congregacion} y de la categoría compartida.`
              : "Aprueba los gastos válidos y registra el pago cuando se haya realizado."}
          </p>
        </div>
        <div className="welcome-total">
          <span>Por revisar</span>
          <strong>{money(stats.pendientes.total)}</strong>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Pendientes</span>
            <span className="stat-icon purple"><Clock3 size={17} /></span>
          </div>
          <strong className="stat-value">{stats.pendientes.count}</strong>
          <div className="stat-foot"><span className="stat-detail">{money(stats.pendientes.total)}</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Aprobados</span>
            <span className="stat-icon green"><Check size={17} /></span>
          </div>
          <strong className="stat-value">{stats.aprobados.count}</strong>
          <div className="stat-foot"><span className="stat-detail">{money(stats.aprobados.total)}</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Pagados</span>
            <span className="stat-icon blue"><HandCoins size={17} /></span>
          </div>
          <strong className="stat-value">{stats.pagados.count}</strong>
          <div className="stat-foot"><span className="stat-detail">{money(stats.pagados.total)}</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Rechazados</span>
            <span className="stat-icon orange"><Ban size={17} /></span>
          </div>
          <strong className="stat-value">{stats.rechazados.count}</strong>
          <div className="stat-foot"><span className="stat-detail">gastos</span></div>
        </div>
      </div>

      <section className="report-intro" id="reportes">
        <div className="report-icon"><FileCheck2 size={20} /></div>
        <div>
          <strong>Reportes y exportación</strong>
          <p>Filtra por período y descarga un reporte CSV o PDF con los gastos seleccionados.</p>
        </div>
        <div className="report-period">
          <Calendar size={15} />
          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
            style={{ fontSize: "10px", padding: "5px 8px", border: "1px solid #e9e8ef", borderRadius: "6px", color: "#555" }}
          />
          <span style={{ color: "#aaa", fontSize: "9px" }}>a</span>
          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
            max={today()}
            style={{ fontSize: "10px", padding: "5px 8px", border: "1px solid #e9e8ef", borderRadius: "6px", color: "#555" }}
          />
          <button className="button button-secondary" onClick={generateReport} style={{ marginLeft: "8px" }}>
            <Download size={14} /> Exportar CSV
          </button>
          <button
            className="button button-secondary"
            onClick={generatePdfReport}
            disabled={filteredGastos.length === 0}
            aria-label="Exportar gastos filtrados a PDF"
          >
            <FileDown size={14} /> Exportar PDF
          </button>
        </div>
      </section>

      <section className="inbox-panel panel">
        <div className="inbox-heading">
          <div>
            <h2>Gastos registrados</h2>
            <p>Gestiona cada gasto según su estado actual.</p>
          </div>
          <label className="inbox-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por concepto, usuario o rubro..."
            />
          </label>
        </div>

        <div className="request-tabs" role="tablist" aria-label="Filtrar gastos">
          {FILTER_TABS.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={activeFilter === key}
              className={activeFilter === key ? "active" : ""}
              onClick={() => setActiveFilter(key)}
            >
              {label}
              {key === "pendiente" && pendingTotal > 0 && <span>{pendingTotal}</span>}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="empty-state">
            <Loader2 size={22} className="spinning" />
            <strong>Cargando gastos...</strong>
          </div>
        ) : (
          <div className="request-list">
            {filteredGastos.map((gasto) => (
              <GastoCard
                key={gasto.id}
                gasto={gasto}
                onAprobar={handleAprobar}
                onRechazar={(id, concepto) => {
                  setRejectModal({ id, concepto });
                  setMotivoRechazo("");
                }}
                onPagar={handlePagar}
                actionLoading={actionLoading}
              />
            ))}
            {filteredGastos.length === 0 && (
              <EmptyState
                title={query ? "No encontramos gastos" : "No hay gastos en esta pestaña"}
                description={query ? "Prueba con otro término de búsqueda." : "Cuando alguien cargue un gasto, aparecerá aquí."}
              />
            )}
          </div>
        )}
      </section>

      {rejectModal && (
        <div className="modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="expense-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">RECHAZAR GASTO</span>
                <h2>¿Rechazar este gasto?</h2>
                <p>Gasto: {rejectModal.concepto}</p>
              </div>
              <button className="icon-button" onClick={() => setRejectModal(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="form-field" style={{ marginBottom: "16px" }}>
              <label style={{ color: "#646377", fontSize: "10px", fontWeight: 600, marginBottom: "7px", display: "block" }}>
                Motivo del rechazo <span className="required-mark">*</span>
              </label>
              <textarea
                rows="3"
                value={motivoRechazo}
                onChange={(e) => setMotivoRechazo(e.target.value)}
                placeholder="Explica por qué se rechaza este gasto..."
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #e9e8ef",
                  borderRadius: "6px",
                  fontSize: "10px",
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setRejectModal(null)}>
                Cancelar
              </button>
              <button
                className="button button-outline-danger"
                onClick={handleRechazar}
                disabled={!motivoRechazo.trim() || actionLoading === rejectModal.id}
              >
                {actionLoading === rejectModal.id ? "Rechazando..." : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function GastoCard({ gasto, onAprobar, onRechazar, onPagar, actionLoading }) {
  const beneficiarioNombre = gasto.beneficiarioNombre || "Beneficiario";

  const initials =
    gasto.tipoBeneficiario === "usuario_interno" && gasto.usuario
      ? `${gasto.usuario.nombre?.charAt(0) || ""}${gasto.usuario.apellido?.charAt(0) || ""}`.toLocaleUpperCase("es")
      : beneficiarioNombre.substring(0, 2).toLocaleUpperCase("es");

  const isProcessing = actionLoading === gasto.id;
  const esUrlExterna = typeof gasto.comprobantePath === "string" && gasto.comprobantePath.startsWith("http");

  return (
    <article className="request-card">
      <div className="request-card-top">
        <span className="requester-avatar">{initials}</span>
        <div className="requester-meta">
          <strong>{beneficiarioNombre}</strong>
          <span>
            #{gasto.id} · {formatDate(gasto.fechaGasto)}
            {gasto.tipoBeneficiario === "proveedor_externo" && " · Proveedor externo"}
          </span>
        </div>
        <StatusBadge status={gasto.estado} />
      </div>

      <div className="request-card-main">
        <div className="request-description">
          <h3>{gasto.concepto}</h3>
          {gasto.aliasTransferencia && <p>Alias: {gasto.aliasTransferencia}</p>}
        </div>
        <strong className="request-amount">{money(gasto.monto)}</strong>
      </div>

      <div className="request-facts">
        <Fact label="Rubro" value={gasto.rubroNombre || "—"} />
        <Fact label="Congregación" value={gasto.congregacionNombre || "—"} />
        <Fact label="Fecha del gasto" value={formatDate(gasto.fechaGasto)} />
        <Fact label="Tipo" value={gasto.tipoBeneficiario === "usuario_interno" ? "Interno" : "Externo"} />
      </div>

      <div className="request-card-bottom">
        {gasto.comprobantePath && (
          <div className="receipt-label">
            <FileCheck2 size={16} />
            <span>
              <strong>Comprobante</strong>
              {esUrlExterna ? (
                <a
                  href={gasto.comprobantePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "inherit", textDecoration: "underline" }}
                >
                  Ver archivo adjunto <ExternalLink size={12} />
                </a>
              ) : (
                <small>{gasto.comprobantePath}</small>
              )}
            </span>
            <span className="receipt-ready">Adjunto</span>
          </div>
        )}

        {gasto.motivoRechazo && (
          <p className="rejection-note">
            <strong>Motivo:</strong> {gasto.motivoRechazo}
            {gasto.rechazadoPorNombre ? ` (por ${gasto.rechazadoPorNombre})` : ""}
          </p>
        )}

        <div className="request-actions">
          {gasto.estado === "pendiente" && (
            <>
              <button
                className="button button-outline-danger"
                onClick={() => onRechazar(gasto.id, gasto.concepto)}
                disabled={isProcessing}
              >
                Rechazar
              </button>
              <button
                className="button button-primary"
                onClick={() => onAprobar(gasto.id)}
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 size={15} className="spinning" /> : <Check size={15} />} Aprobar
              </button>
            </>
          )}

          {gasto.estado === "aprobado" && (
            <button
              className="button button-paid"
              onClick={() => onPagar(gasto.id)}
              disabled={isProcessing}
            >
              {isProcessing ? <Loader2 size={16} className="spinning" /> : <HandCoins size={16} />} Registrar pago
            </button>
          )}

          {gasto.estado === "pagado" && (
            <span className="completed-note">
              <Check size={15} /> Pagado {gasto.fechaPago ? `el ${formatDateTime(gasto.fechaPago)}` : ""}
            </span>
          )}

          {gasto.estado === "rechazado" && (
            <span className="completed-note rejected-note-label">Gasto rechazado</span>
          )}
        </div>
      </div>
    </article>
  );
}

function Fact({ label, value }) {
  return (
    <div className="request-fact">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}