import { apiRequest } from "./apiClient.js";

export async function fetchGastos(filters = {}) {
  const params = new URLSearchParams();
  if (filters.estado) params.append("estado", filters.estado);
  if (filters.rubroId) params.append("rubroId", filters.rubroId);
  if (filters.congregacionId) params.append("congregacionId", filters.congregacionId);
  const query = params.toString();
  const response = await apiRequest(`/gastos${query ? `?${query}` : ""}`);
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al obtener los gastos.");
  }
  return response.json();
}

export async function fetchGastoById(id) {
  const response = await apiRequest(`/gastos/${id}`);
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al obtener el gasto.");
  }
  return response.json();
}

export async function crearGasto(gastoDTO) {
  const response = await apiRequest("/gastos/cargar", {
    method: "POST",
    body: JSON.stringify(gastoDTO),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al crear el gasto.");
  }
  return response.json();
}

export async function aprobarGasto(id, usuarioAutorizadorId) {
  const response = await apiRequest(`/gastos/${id}/aprobar?usuarioAutorizadorId=${usuarioAutorizadorId}`, {
    method: "PATCH",
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al aprobar el gasto.");
  }
  return response.json();
}

export async function rechazarGasto(id, motivoRechazo) {
  const response = await apiRequest(`/gastos/${id}/rechazar`, {
    method: "PATCH",
    body: JSON.stringify({ motivoRechazo }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al rechazar el gasto.");
  }
  return response.json();
}

export async function pagarGasto(id, usuarioPagadorId, comprobantePagoPath) {
  const body = comprobantePagoPath ? { comprobantePagoPath } : undefined;
  const response = await apiRequest(`/gastos/${id}/pagar?usuarioPagadorId=${usuarioPagadorId}`, {
    method: "PATCH",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al registrar el pago.");
  }
  return response.json();
}
