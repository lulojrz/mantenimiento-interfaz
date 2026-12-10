import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, AUTH_TOKEN_STORAGE_KEY } from "../services/apiClient.js";
import { useAuth } from "./AuthContext.jsx";

const GastoContext = createContext(null);

function getErrorMessage(payload, fallback) {
  if (typeof payload?.message === "string" && payload.message.trim()) return payload.message;
  if (typeof payload?.mensaje === "string" && payload.mensaje.trim()) return payload.mensaje;
  if (typeof payload?.error === "string" && payload.error.trim()) return payload.error;
  return fallback;
}

function getAuthHeaders(extraHeaders = {}) {
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };
}

function normalizeGasto(raw) {
  if (!raw || typeof raw !== "object") return null;

  const beneficiarioNombre =
    raw.tipoBeneficiario === "proveedor_externo"
      ? raw.proveedorExterno || "Proveedor externo"
      : raw.usuario
        ? `${raw.usuario.nombre} ${raw.usuario.apellido}`.trim()
        : "Usuario interno";

  return {
    ...raw,
    congregacionId: raw.congregacionId ?? raw.congregacion?.id ?? null,
    monto: Number(raw.monto ?? 0),
    beneficiarioNombre,
    congregacionNombre: raw.congregacion?.nombre ?? "",
    rubroNombre: raw.rubro?.nombre ?? "",
    rubroTipo: raw.rubro?.tipo ?? "",
    autorizadoPorNombre: raw.autorizadoPorUsuario
      ? `${raw.autorizadoPorUsuario.nombre} ${raw.autorizadoPorUsuario.apellido}`.trim()
      : null,
    rechazadoPorNombre: raw.rechazadoPorUsuario
      ? `${raw.rechazadoPorUsuario.nombre} ${raw.rechazadoPorUsuario.apellido}`.trim()
      : null,
    pagadoPorNombre: raw.pagadoPorUsuario
      ? `${raw.pagadoPorUsuario.nombre} ${raw.pagadoPorUsuario.apellido}`.trim()
      : null,
  };
}

export function GastoProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const sessionGeneration = useRef(0);
  const fetchRequestId = useRef(0);
  const roleKey = typeof user?.rol === "string" ? user.rol : user?.rol?.nombre ?? "";
  const sessionScope = isAuthenticated
    ? `${user?.id ?? ""}:${roleKey}:${user?.congregacionId ?? ""}`
    : "";
  const previousSessionScope = useRef(sessionScope);
  const [gastos, setGastos] = useState([]);
  const [gastoSeleccionado, setGastoSeleccionado] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pagination, setPagination] = useState({
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
  });

  useEffect(() => {
    if (previousSessionScope.current === sessionScope) return;
    previousSessionScope.current = sessionScope;
    sessionGeneration.current += 1;
    fetchRequestId.current += 1;
    setGastos([]);
    setGastoSeleccionado(null);
    setPagination({ page: 0, size: 20, totalElements: 0, totalPages: 0, first: true, last: true });
    setIsLoading(false);
    setIsSubmitting(false);
  }, [sessionScope]);

  // 1. Listar gastos con filtros opcionales (estado, rubroId, congregacionId, usuarioId, fechaDesde, fechaHasta)
  const fetchGastos = useCallback(async (filtros = {}) => {
    const requestGeneration = sessionGeneration.current;
    const requestId = ++fetchRequestId.current;
    setIsLoading(true);
    try {
      const requestParams = { page: 0, size: 20, ...filtros };
      const baseParams = new URLSearchParams();
      Object.entries(requestParams).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") {
          baseParams.append(key, value);
        }
      });

      const query = baseParams.toString();
      const response = await apiRequest(`/gastos${query ? `?${query}` : ""}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudieron obtener los gastos."));
      }
      const content = Array.isArray(payload) ? payload : payload?.content;
      if (!Array.isArray(content)) throw new Error("El servidor devolvió una lista de gastos inválida.");

      if (requestGeneration !== sessionGeneration.current || requestId !== fetchRequestId.current) return [];

      const listaNormalizada = content
        .map(normalizeGasto)
        .filter(Boolean);

      setGastos(listaNormalizada);
      setPagination(Array.isArray(payload) ? {
        page: Number(requestParams.page) || 0,
        size: Number(requestParams.size) || 20,
        totalElements: listaNormalizada.length,
        totalPages: 1,
        first: true,
        last: true,
      } : {
        page: payload.number ?? Number(requestParams.page) ?? 0,
        size: payload.size ?? Number(requestParams.size) ?? 20,
        totalElements: payload.totalElements ?? listaNormalizada.length,
        totalPages: payload.totalPages ?? 1,
        first: payload.first ?? true,
        last: payload.last ?? true,
      });
      return listaNormalizada;
    } finally {
      if (requestGeneration === sessionGeneration.current && requestId === fetchRequestId.current) setIsLoading(false);
    }
  }, []);

  const fetchAllGastos = useCallback(async (filtros = {}) => {
    const size = 100;
    const params = new URLSearchParams();
    Object.entries({ ...filtros, page: 0, size }).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        params.set(key, value);
      }
    });
    const response = await apiRequest(`/gastos?${params.toString()}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(getErrorMessage(payload, "No se pudieron obtener los gastos."));
    const pageContent = Array.isArray(payload) ? payload : payload?.content;
    if (!Array.isArray(pageContent)) throw new Error("El servidor devolvió una lista de gastos inválida.");

    const results = [...pageContent];
    const totalPages = Array.isArray(payload) ? 1 : Number(payload.totalPages ?? 1);
    for (let page = 1; page < totalPages; page += 1) {
      const pageParams = new URLSearchParams(params);
      pageParams.set("page", String(page));
      const pageResponse = await apiRequest(`/gastos?${pageParams.toString()}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      const pagePayload = await pageResponse.json().catch(() => null);
      if (!pageResponse.ok) {
        throw new Error(getErrorMessage(pagePayload, "No se pudieron obtener todos los gastos para exportar."));
      }
      const nextContent = Array.isArray(pagePayload) ? pagePayload : pagePayload?.content;
      if (!Array.isArray(nextContent)) throw new Error("El servidor devolvió una página de gastos inválida.");
      results.push(...nextContent);
    }
    return results.map(normalizeGasto).filter(Boolean);
  }, []);

  // 2. Obtener detalle de un gasto por ID
  const fetchGastoPorId = useCallback(async (id) => {
    const requestGeneration = sessionGeneration.current;
    setIsLoading(true);
    try {
      const response = await apiRequest(`/gastos/${id}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo cargar el detalle del gasto."));
      }
      if (requestGeneration !== sessionGeneration.current) return null;

      const normalizado = normalizeGasto(payload);
      setGastoSeleccionado(normalizado);
      return normalizado;
    } finally {
      if (requestGeneration === sessionGeneration.current) setIsLoading(false);
    }
  }, []);

  // 3. Cargar nuevo gasto (multipart/form-data para datos + comprobante en Supabase)
  const cargarGasto = useCallback(async (datosGasto, archivo = null) => {
    const requestGeneration = sessionGeneration.current;
    setIsSubmitting(true);
    try {
      const formData = new FormData();

      Object.entries(datosGasto).forEach(([key, value]) => {
        if (value !== undefined && value !== null && String(value).trim() !== "") {
          formData.append(key, value);
        }
      });

      if (archivo) {
        formData.append("archivo", archivo);
      }

      // Importante: NO definir Content-Type manualmente para que el navegador agregue el boundary del FormData
      const response = await apiRequest("/gastos/cargar", {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo registrar el gasto."));
      }
      if (requestGeneration !== sessionGeneration.current) return null;

      const nuevoGasto = normalizeGasto(payload);
      setGastos((prev) => [nuevoGasto, ...prev]);
      return nuevoGasto;
    } finally {
      if (requestGeneration === sessionGeneration.current) setIsSubmitting(false);
    }
  }, []);

  // 4. Pantalla Autorizar: Aprobar gasto
  const aprobarGasto = useCallback(async (id) => {
    const requestGeneration = sessionGeneration.current;
    setIsSubmitting(true);
    try {
      const response = await apiRequest(`/gastos/${id}/aprobar`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo aprobar el gasto."));
      }
      if (requestGeneration !== sessionGeneration.current) return null;

      const actualizado = normalizeGasto(payload);
      setGastos((prev) => prev.map((g) => (g.id === id ? actualizado : g)));
      setGastoSeleccionado((prev) => (prev?.id === id ? actualizado : prev));
      return actualizado;
    } finally {
      if (requestGeneration === sessionGeneration.current) setIsSubmitting(false);
    }
  }, []);

  // 5. Pantalla Autorizar: Rechazar gasto con motivo
  const rechazarGasto = useCallback(async (id, motivoRechazo) => {
    const requestGeneration = sessionGeneration.current;
    setIsSubmitting(true);
    try {
      const response = await apiRequest(`/gastos/${id}/rechazar`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ motivoRechazo }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo rechazar el gasto."));
      }
      if (requestGeneration !== sessionGeneration.current) return null;

      const actualizado = normalizeGasto(payload);
      setGastos((prev) => prev.map((g) => (g.id === id ? actualizado : g)));
      setGastoSeleccionado((prev) => (prev?.id === id ? actualizado : prev));
      return actualizado;
    } finally {
      if (requestGeneration === sessionGeneration.current) setIsSubmitting(false);
    }
  }, []);

  // 6. Pantalla Pagar: Registrar pago realizado (con comprobante opcional)
  const pagarGasto = useCallback(async (id, { archivoPago = null, comprobantePagoPath = "" } = {}) => {
    const requestGeneration = sessionGeneration.current;
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      if (archivoPago) {
        formData.append("archivoPago", archivoPago);
      }
      if (comprobantePagoPath && comprobantePagoPath.trim()) {
        formData.append("comprobantePagoPath", comprobantePagoPath.trim());
      }

      const response = await apiRequest(`/gastos/${id}/pagar`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: formData,
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(getErrorMessage(payload, "No se pudo registrar el pago del gasto."));
      }
      if (requestGeneration !== sessionGeneration.current) return null;

      const actualizado = normalizeGasto(payload);
      setGastos((prev) => prev.map((g) => (g.id === id ? actualizado : g)));
      setGastoSeleccionado((prev) => (prev?.id === id ? actualizado : prev));
      return actualizado;
    } finally {
      if (requestGeneration === sessionGeneration.current) setIsSubmitting(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      gastos,
      pagination,
      gastoSeleccionado,
      isLoading,
      isSubmitting,
      fetchGastos,
      fetchAllGastos,
      fetchGastoPorId,
      cargarGasto,
      aprobarGasto,
      rechazarGasto,
      pagarGasto,
      setGastoSeleccionado,
    }),
    [
      gastos,
      pagination,
      gastoSeleccionado,
      isLoading,
      isSubmitting,
      fetchGastos,
      fetchAllGastos,
      fetchGastoPorId,
      cargarGasto,
      aprobarGasto,
      rechazarGasto,
      pagarGasto,
    ]
  );

  return <GastoContext.Provider value={value}>{children}</GastoContext.Provider>;
}

export function useGastos() {
  const context = useContext(GastoContext);
  if (!context) throw new Error("useGastos debe usarse dentro de GastoProvider.");
  return context;
}