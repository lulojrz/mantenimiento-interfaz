function normalizeName(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getCongregationName(congregation) {
  if (typeof congregation === "string") return congregation;
  return congregation?.nombre ?? congregation?.name ?? "";
}

export function getCongregationId(congregation) {
  if (typeof congregation === "number" || typeof congregation === "string") return congregation;
  return congregation?.id ?? congregation?.congregacionId ?? null;
}

export function isSharedCongregation(congregation) {
  return normalizeName(getCongregationName(congregation)) === "todas las congregaciones";
}

export function isUserCongregation(congregation, user) {
  const congregationId = typeof congregation === "object" && congregation !== null
    ? getCongregationId(congregation)
    : null;
  if (congregationId != null && user?.congregacionId != null) {
    return String(congregationId) === String(user.congregacionId);
  }

  const userCongregationName = typeof user?.congregacion === "string"
    ? user.congregacion
    : getCongregationName(user?.congregacion);
  return Boolean(userCongregationName) &&
    normalizeName(getCongregationName(congregation)) === normalizeName(userCongregationName);
}

export function canUseCongregation(congregation, user) {
  return isSharedCongregation(congregation) || isUserCongregation(congregation, user);
}

export function getCongregationList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.congregaciones)) return payload.congregaciones;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.congregaciones)) return payload.data.congregaciones;
  return [];
}
