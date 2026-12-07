import { apiRequest } from "./apiClient.js";

export async function fetchRubros() {
  const response = await apiRequest("/rubros");
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al obtener los rubros.");
  }
  return response.json();
}

export async function fetchCongregaciones() {
  const response = await apiRequest("/congregaciones");
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al obtener las congregaciones.");
  }
  return response.json();
}

export async function fetchUsuarios() {
  const response = await apiRequest("/usuarios");
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.error || "Error al obtener los usuarios.");
  }
  return response.json();
}

export async function crearUsuario(usuario) {
  const response = await apiRequest("/usuarios/crear", {
    method: "POST",
    body: JSON.stringify(usuario),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.mensaje || err?.error || "No se pudo crear la cuenta.");
  }
}

export async function activarUsuario(id) {
  const response = await apiRequest(`/usuarios/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ activo: true }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.mensaje || err?.error || "No se pudo activar el usuario.");
  }
}

export async function actualizarUsuario(id, cambios) {
  const response = await apiRequest(`/usuarios/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(cambios),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw new Error(err?.message || err?.mensaje || err?.error || "No se pudo actualizar el usuario.");
  }
  return response.json().catch(() => null);
}
