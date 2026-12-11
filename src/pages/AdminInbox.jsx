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
  History,
  Loader2,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import InlineAlert from "../components/InlineAlert.jsx";
import Modal from "../components/Modal.jsx";
import PageHeading from "../components/PageHeading.jsx";
import PaginationControls from "../components/PaginationControls.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatDate, formatDateTime, money, today } from "../utils/format.js";
import { escapeCsvCell } from "../utils/csv.js";
import { useGastos } from "../context/GastosContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchCongregaciones } from "../services/catalogoService.js";
import { apiRequest } from "../services/apiClient.js";
import { isAdministrator, isCongregationTreasurer } from "../routes/ProtectedRoute.jsx";
import {
  canUseCongregation,
  getCongregationId,
  getCongregationList,
  isUserCongregation,
} from "../utils/congregation.js";

const FILTER_TABS = [
  { key: "all", label: "Todas" },
  { key: "pendiente", label: "Pendientes" },
  { key: "aprobado", label: "Aprobadas" },
  { key: "pagado", label: "Pagadas" },
  { key: "rechazado", label: "Rechazadas" },
];

export default function AdminInbox({ announce }) {
  const { user } = useAuth();
  const isTreasurer = isCongregationTreasurer(user?.rol);
  const canManageActions = isAdministrator(user?.rol);
  const {
    gastos,
    pagination,
    isLoading,
    fetchGastos,
    fetchAllGastos,
    aprobarGasto,
    rechazarGasto,
    pagarGasto,
  } = useGastos();

  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [motivoRechazo, setMotivoRechazo] = useState("");
  const [page, setPage] = useState(0);
  const [historyModal, setHistoryModal] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyEntries, setHistoryEntries] = useState([]);
  const [serverStats, setServerStats] = useState(null);
  const [reportStats, setReportStats] = useState(null);
  const [reportStatsLoading, setReportStatsLoading] = useState(false);
  const [exportingFormat, setExportingFormat] = useState(null);

  // Filtro de período (se envía directo al backend para aprovechar los índices de MySQL)
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [reportCongregationId, setReportCongregationId] = useState("all");
  const [congregaciones, setCongregaciones] = useState([]);

  useEffect(() => {
    const timeout = window.setTimeout(() => fetchGastos({
      page,
      size: 20,
      fechaDesde,
      fechaHasta,
      estado: activeFilter === "all" ? undefined : activeFilter,
      q: query,
    }).catch((err) => {
      if (announce) announce(err.message || "Error al cargar los gastos.", "error");
    }), 250);
    return () => window.clearTimeout(timeout);
  }, [fetchGastos, fechaDesde, fechaHasta, activeFilter, query, page, announce]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (fechaDesde) params.set("fechaDesde", fechaDesde);
    if (fechaHasta) params.set("fechaHasta", fechaHasta);
    const queryParams = params.toString();
    const timeout = window.setTimeout(() => apiRequest(`/gastos/estadisticas${queryParams ? `?${queryParams}` : ""}`)
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.mensaje || "No se pudieron cargar las estadísticas.");
        if (active) setServerStats(payload);
      })
      .catch((err) => {
        if (active && announce) announce(err.message || "No se pudieron cargar las estadísticas.", "error");
      }), 250);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [fechaDesde, fechaHasta, announce]);

 /* useEffect(() => {
    let isMounted = true;
    fetchCongregaciones()
      .then((payload) => {
        if (isMounted) {
          setCongregaciones(
            getCongregationList(payload).filter((congregation) =>
              isTreasurer
                ? isUserCongregation(congregation, user)
                : canUseCongregation(congregation, user)
            )
          );
        }
      })
      .catch((err) => {
        if (isMounted && announce) {
          announce(err.message || "No se pudieron cargar las congregaciones.", "error");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [announce, isTreasurer, user]);*/

  useEffect(() => {
    if (reportCongregationId === "all") {
      setReportStats(null);
      setReportStatsLoading(false);
      return undefined;
    }

    let active = true;
    const params = new URLSearchParams({ congregacionId: reportCongregationId });
    if (fechaDesde) params.set("fechaDesde", fechaDesde);
    if (fechaHasta) params.set("fechaHasta", fechaHasta);
    setReportStatsLoading(true);
    setReportStats(null);
    const timeout = window.setTimeout(() => {
      apiRequest(`/gastos/estadisticas?${params.toString()}`)
        .then(async (response) => {
          const payload = await response.json().catch(() => null);
          if (!response.ok) throw new Error(payload?.mensaje || "No se pudo cargar el resumen del reporte.");
          if (active) setReportStats(payload);
        })
        .catch((err) => {
          if (active && announce) announce(err.message || "No se pudo cargar el resumen del reporte.", "error");
        })
        .finally(() => {
          if (active) setReportStatsLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [reportCongregationId, fechaDesde, fechaHasta, announce]);

  const filteredGastos = gastos;

  const reportCongregation = congregaciones.find(
    (congregation) => String(getCongregationId(congregation)) === reportCongregationId
  );
  const reportFileScope = reportCongregation
    ? `congregacion-${getCongregationId(reportCongregation)}`
    : isTreasurer ? "mi-congregacion" : "propia-y-compartida";
  const reportSummary = reportCongregationId === "all" ? serverStats : reportStats;
  const stats = useMemo(() => {
    const states = serverStats?.estados ?? [];
    const getState = (name) => states.find((item) => item.estado === name);
    const pending = getState("pendiente");
    const approved = getState("aprobado");
    const paid = getState("pagado");
    const rejected = getState("rechazado");
    return {
      pendientes: { count: pending?.cantidad ?? 0, total: Number(pending?.monto ?? 0) },
      aprobados: { count: approved?.cantidad ?? 0, total: Number(approved?.monto ?? 0) },
      pagados: { count: paid?.cantidad ?? 0, total: Number(paid?.monto ?? 0) },
      rechazados: { count: rejected?.cantidad ?? 0 },
      total: Number(serverStats?.totalMonto ?? 0),
    };
  }, [serverStats]);

  // Acciones conectadas al JWT (ya no requieren enviar user.id por parámetro)
  const handleAprobar = async (id) => {
    setActionLoading(id);
    try {
      await aprobarGasto(id);
      if (announce) announce("Gasto aprobado correctamente.");
    } catch (err) {
      if (announce) announce(err.message || "Error al aprobar.", "error");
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
      if (announce) announce(err.message || "Error al rechazar.", "error");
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
      if (announce) announce(err.message || "Error al registrar el pago.", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const loadReportGastos = () => fetchAllGastos({
    estado: activeFilter === "all" ? undefined : activeFilter,
    q: query,
    fechaDesde,
    fechaHasta,
    congregacionId: reportCongregationId === "all" ? undefined : reportCongregationId,
  });

  const openHistory = async (gasto) => {
    setHistoryModal(gasto);
    setHistoryEntries([]);
    setHistoryError("");
    setHistoryLoading(true);
    try {
      const response = await apiRequest(`/gastos/${encodeURIComponent(gasto.id)}/historial`);
      const payload = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(payload)) {
        throw new Error(payload?.mensaje || "No se pudo cargar el historial del gasto.");
      }
      setHistoryEntries(payload);
    } catch (error) {
      setHistoryError(error.message || "No se pudo cargar el historial del gasto.");
    } finally {
      setHistoryLoading(false);
    }
  };

  // Exportar CSV con trazabilidad completa
  const generateReport = async () => {
    setExportingFormat("csv");
    try {
    const reportGastos = await loadReportGastos();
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

    reportGastos.forEach((g) => {
      rows.push([
        g.id,
        g.concepto || "",
        g.beneficiarioNombre || "",
        g.rubroNombre || "",
        g.congregacionNombre || "",
        g.fechaGasto || "",
        g.monto,
        g.estado,
        g.autorizadoPorNombre || "",
        g.pagadoPorNombre || "",
        g.motivoRechazo || "",
        g.fechaPago || "",
      ]);
    });

    const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-gastos-${reportFileScope}-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    if (announce) announce("Reporte descargado.");
    } catch (error) {
      if (announce) announce(error.message || "No se pudo generar el reporte CSV.", "error");
    } finally {
      setExportingFormat(null);
    }
  };

  const generatePdfReport = async () => {
    setExportingFormat("pdf");
    try {
      const reportGastos = await loadReportGastos();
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
        `Congregación: ${reportCongregation?.nombre ?? reportCongregation?.name ?? "Propia + compartida"}`,
        activeFilter !== "all" ? `Estado: ${FILTER_TABS.find((tab) => tab.key === activeFilter)?.label || activeFilter}` : "",
        fechaDesde ? `Desde: ${formatDate(fechaDesde)}` : "",
        fechaHasta ? `Hasta: ${formatDate(fechaHasta)}` : "",
        query.trim() ? `Búsqueda: ${query.trim().slice(0, 40)}` : "",
      ].filter(Boolean);
      if (filters.length) doc.text(filters.join("  ·  "), 14, 29);

      const reportTotal = reportGastos.reduce((sum, gasto) => sum + gasto.monto, 0);
      const average = reportGastos.length ? reportTotal / reportGastos.length : 0;
      const summaryCards = [
        { label: "Gastos incluidos", value: String(reportGastos.length), color: [240, 237, 255], text: [103, 87, 190] },
        { label: "Monto total", value: money(reportTotal), color: [234, 247, 241], text: [57, 137, 108] },
        { label: "Promedio por gasto", value: money(average), color: [234, 245, 251], text: [65, 137, 177] },
        { label: "Pendientes", value: String(reportGastos.filter((gasto) => gasto.estado === "pendiente").length), color: [255, 244, 229], text: [194, 132, 57] },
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
        count: reportGastos.filter((gasto) => gasto.estado === state.key).length,
        amount: reportGastos
          .filter((gasto) => gasto.estado === state.key)
          .reduce((sum, gasto) => sum + gasto.monto, 0),
      }));
      const categoryRows = [...reportGastos.reduce((categories, gasto) => {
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
      const rows = reportGastos.map((gasto) => [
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
            `Gastos: ${reportGastos.length}  ·  Total: ${money(reportTotal)}`,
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

      doc.save(`reporte-gastos-${reportFileScope}-${today()}.pdf`);
      if (announce) announce("Reporte PDF descargado.");
    } catch (error) {
      if (announce) announce(error.message || "No se pudo generar el reporte PDF.", "error");
    } finally {
      setExportingFormat(null);
    }
  };

  const pendingTotal = stats.pendientes.count;
  return (
    <>
      <PageHeading
        eyebrow="GESTIÓN DE GASTOS"
        title="Bandeja de gastos"
        description={isTreasurer
          ? `Consulta todos los gastos de ${user.congregacion}. También puedes registrar solicitudes en modo solicitante.`
          : "Administra los gastos de tu congregación y los de todas las congregaciones."}
      />

      <section className="admin-welcome">
        <div className="welcome-icon"><UsersRound size={20} /></div>
        <div className="welcome-copy">
          <strong>
            {isTreasurer
              ? `Hola, ${user?.nombre}. Hay ${pendingTotal} ${pendingTotal === 1 ? "gasto pendiente" : "gastos pendientes"} en tu congregación.`
              : `Hola, ${user?.nombre}. Tienes ${pendingTotal} ${pendingTotal === 1 ? "gasto" : "gastos"} por revisar.`}
          </strong>
          <p>
            {isTreasurer
              ? `Vista de solo lectura: se muestran los gastos de ${user.congregacion}.`
              : `Puedes aprobar, rechazar y registrar pagos de ${user.congregacion} y de Todas las congregaciones.`}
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
          <p>Filtra por período y congregación para descargar el reporte en CSV o PDF.</p>
        </div>
        <div className="report-period">
          <Calendar size={15} />
          <select
            aria-label="Congregación para el reporte"
            value={reportCongregationId}
            onChange={(event) => setReportCongregationId(event.target.value)}
          >
            <option value="all">
              {isTreasurer ? "Mi congregación" : "Mi congregación + Todas las congregaciones"}
            </option>
            {congregaciones.map((congregation) => {
              const id = getCongregationId(congregation);
              return id == null ? null : (
                <option key={id} value={String(id)}>
                  {congregation.nombre ?? congregation.name ?? "Congregación"}
                </option>
              );
            })}
          </select>
          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => { setFechaDesde(e.target.value); setPage(0); }}
            style={{ fontSize: "10px", padding: "5px 8px", border: "1px solid #e9e8ef", borderRadius: "6px", color: "#555" }}
          />
          <span style={{ color: "#aaa", fontSize: "9px" }}>a</span>
          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => { setFechaHasta(e.target.value); setPage(0); }}
            max={today()}
            style={{ fontSize: "10px", padding: "5px 8px", border: "1px solid #e9e8ef", borderRadius: "6px", color: "#555" }}
          />
          <button
            className="button button-secondary"
            onClick={generateReport}
            style={{ marginLeft: "8px" }}
            disabled={exportingFormat !== null}
          >
            {exportingFormat === "csv" ? <Loader2 size={14} className="spinning" /> : <Download size={14} />}
            {exportingFormat === "csv" ? "Preparando..." : "Exportar CSV"}
          </button>
          <button
            className="button button-secondary"
            onClick={generatePdfReport}
            aria-label="Exportar gastos filtrados a PDF"
            disabled={exportingFormat !== null}
          >
            {exportingFormat === "pdf" ? <Loader2 size={14} className="spinning" /> : <FileDown size={14} />}
            {exportingFormat === "pdf" ? "Preparando..." : "Exportar PDF"}
          </button>
        </div>
      </section>

      <section className="report-preview panel" aria-label="Vista previa del reporte">
        <div className="report-preview-heading">
          <div>
            <span className="report-preview-kicker">VISTA PREVIA</span>
            <h2>Resumen del período</h2>
            <p>
              {reportCongregation?.nombre ?? reportCongregation?.name ?? (isTreasurer ? user.congregacion : "Tu congregación y Todas las congregaciones")}
              {` · ${fechaDesde ? formatDate(fechaDesde) : "Cualquier fecha"} a ${fechaHasta ? formatDate(fechaHasta) : "Cualquier fecha"}`}
            </p>
          </div>
          {reportSummary && (
            <div className="report-preview-total">
              <strong>{money(Number(reportSummary.totalMonto ?? 0))}</strong>
              <span>{reportSummary.totalGastos ?? 0} gastos incluidos</span>
            </div>
          )}
        </div>

        {reportStatsLoading || !reportSummary ? (
          <div className="report-preview-loading">
            {reportStatsLoading ? (
              <><Loader2 size={17} className="spinning" /> Cargando resumen...</>
            ) : (
              "El resumen aparecerá cuando se carguen los datos."
            )}
          </div>
        ) : (
          <>
            <div className="report-status-cards">
              {FILTER_TABS.filter((tab) => tab.key !== "all").map((tab) => {
                const state = reportSummary.estados?.find((item) => item.estado === tab.key);
                return (
                  <article className={`report-status-card report-status-${tab.key}`} key={tab.key}>
                    <span>{tab.label}</span>
                    <strong>{state?.cantidad ?? 0}</strong>
                    <small>{money(Number(state?.monto ?? 0))}</small>
                  </article>
                );
              })}
            </div>
            <div className="report-monthly-wrap">
              <div className="report-monthly-heading">
                <strong>Desglose mensual</strong>
                <span>Últimos 6 meses con actividad · cantidad y monto</span>
              </div>
              {(reportSummary.meses ?? []).length ? (
                <div className="report-monthly-table" role="table" aria-label="Desglose mensual del reporte">
                  <div className="report-monthly-row report-monthly-header" role="row">
                    <strong role="columnheader">Mes</strong>
                    {FILTER_TABS.filter((tab) => tab.key !== "all").map((tab) => (
                      <strong role="columnheader" key={tab.key}>{tab.label}</strong>
                    ))}
                  </div>
                  {reportSummary.meses.slice(-6).map((month) => (
                    <div className="report-monthly-row" role="row" key={month.mes}>
                      <strong role="rowheader">{new Intl.DateTimeFormat("es", { month: "short", year: "numeric" }).format(new Date(`${month.mes}-01T12:00:00`))}</strong>
                      {FILTER_TABS.filter((tab) => tab.key !== "all").map((tab) => {
                        const state = month.estados?.find((item) => item.estado === tab.key);
                        return (
                          <span role="cell" key={tab.key}>
                            <strong>{state?.cantidad ?? 0}</strong>
                            <small>{money(Number(state?.monto ?? 0))}</small>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="report-empty">No hay movimientos en el período seleccionado.</p>
              )}
            </div>
          </>
        )}
      </section>

      <section className="inbox-panel panel">
        <div className="inbox-heading">
          <div>
            <h2>Gastos registrados</h2>
            <p>{isTreasurer ? "Consulta los gastos de tu congregación." : "Gestiona cada gasto según su estado actual."}</p>
          </div>
          <label className="inbox-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(0); }}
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
              onClick={() => { setActiveFilter(key); setPage(0); }}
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
                announce={announce}
                canManageActions={canManageActions}
                onOpenHistory={openHistory}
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
        {!isLoading && (
          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalElements={pagination.totalElements}
            onPageChange={setPage}
          />
        )}
      </section>

      {historyModal && (
        <Modal
          onClose={() => setHistoryModal(null)}
          labelledBy="expense-history-title"
          className="expense-modal history-dialog"
        >
          <div className="modal-heading">
            <div>
              <span className="modal-kicker">AUDITORÍA</span>
              <h2 id="expense-history-title">Historial del gasto</h2>
              <p>{historyModal.concepto} · #{historyModal.id}</p>
            </div>
            <button type="button" className="icon-button" onClick={() => setHistoryModal(null)} aria-label="Cerrar historial">
              <X size={18} />
            </button>
          </div>
          {historyLoading ? (
            <div className="empty-state"><Loader2 size={20} className="spinning" /><strong>Cargando historial...</strong></div>
          ) : historyError ? (
            <InlineAlert type="error">{historyError}</InlineAlert>
          ) : historyEntries.length === 0 ? (
            <EmptyState title="Sin movimientos" description="Todavía no hay acciones registradas para este gasto." />
          ) : (
            <ol className="history-timeline">
              {historyEntries.map((entry) => (
                <li key={entry.id}>
                  <span className="history-marker" />
                  <div>
                    <strong>
                      {entry.estadoAnterior
                        ? `${entry.estadoAnterior} a ${entry.estadoNuevo}`
                        : entry.estadoNuevo || entry.accion || "Actualización"}
                    </strong>
                    <p>{entry.actorNombre || "Usuario"}{entry.motivo ? ` · ${entry.motivo}` : ""}</p>
                    <time>{entry.creadoEn ? formatDateTime(entry.creadoEn) : "Fecha no disponible"}</time>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Modal>
      )}

      {rejectModal && (
        <Modal onClose={() => setRejectModal(null)} labelledBy="reject-expense-title" className="expense-modal">
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">RECHAZAR GASTO</span>
                <h2 id="reject-expense-title">¿Rechazar este gasto?</h2>
                <p>Gasto: {rejectModal.concepto}</p>
              </div>
              <button className="icon-button" onClick={() => setRejectModal(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <label className="form-field rejection-reason-field">
                Motivo del rechazo <span className="required-mark">*</span>
              <textarea
                rows="3"
                required
                value={motivoRechazo}
                onChange={(e) => setMotivoRechazo(e.target.value)}
                placeholder="Explica por qué se rechaza este gasto..."
              />
            </label>
            <InlineAlert type="info">El motivo quedará visible en el historial del gasto.</InlineAlert>
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={() => setRejectModal(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="button button-outline-danger"
                onClick={handleRechazar}
                disabled={!motivoRechazo.trim() || actionLoading === rejectModal.id}
              >
                {actionLoading === rejectModal.id ? "Rechazando..." : "Confirmar rechazo"}
              </button>
            </div>
        </Modal>
      )}
    </>
  );
}

function GastoCard({ gasto, announce, canManageActions, onAprobar, onRechazar, onPagar, onOpenHistory, actionLoading }) {
  const beneficiarioNombre = gasto.beneficiarioNombre || "Beneficiario";

  const initials =
    gasto.tipoBeneficiario === "usuario_interno" && gasto.usuario
      ? `${gasto.usuario.nombre?.charAt(0) || ""}${gasto.usuario.apellido?.charAt(0) || ""}`.toLocaleUpperCase("es")
      : beneficiarioNombre.substring(0, 2).toLocaleUpperCase("es");

  const isProcessing = actionLoading === gasto.id;
  const hasReceipt = typeof gasto.comprobantePath === "string" && gasto.comprobantePath.trim();

  const handleOpenReceipt = async (event) => {
    event.preventDefault();
    const previewWindow = window.open("about:blank", "_blank");
    if (!previewWindow) {
      if (announce) announce("Permite las ventanas emergentes para abrir el comprobante.", "error");
      return;
    }

    try {
      const response = await apiRequest(`/gastos/${encodeURIComponent(gasto.id)}/comprobante`);
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.mensaje || "No se pudo abrir el comprobante.");
      }

      const signedUrl = new URL(payload?.signedUrl);
      if (signedUrl.protocol !== "https:" && signedUrl.protocol !== "http:") {
        throw new Error("El servidor devolvió un enlace de comprobante inválido.");
      }
      previewWindow.location.replace(signedUrl.href);
    } catch (error) {
      previewWindow.close();
      if (announce) announce(error.message || "No se pudo abrir el comprobante.", "error");
    }
  };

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
        {hasReceipt && (
          <div className="receipt-label">
            <FileCheck2 size={16} />
            <span>
              <strong>Comprobante</strong>
              <button type="button" className="receipt-open-button" onClick={handleOpenReceipt}>
                Ver archivo adjunto <ExternalLink size={12} />
              </button>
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
          <button type="button" className="button button-secondary history-action" onClick={() => onOpenHistory(gasto)}>
            <History size={14} /> Historial
          </button>
          {canManageActions && gasto.estado === "pendiente" && (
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

          {canManageActions && gasto.estado === "aprobado" && (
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