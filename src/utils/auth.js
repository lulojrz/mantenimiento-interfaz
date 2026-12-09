export function normalizeUser(payload) {
  const source =
    payload.user ??
    payload.usuario ??
    payload.data?.user ??
    payload.data?.usuario ??
    payload.data ??
    payload;
  const alias =
    source.alias ??
    source.aliasAsociado ??
    source.alias_asociado ??
    source.aliasTransferencia ??
    source.aliasMP ??
    source.aliasMp ??
    source.alias_mp ??
    source.cuenta?.alias;
  const congregation = source.congregacion ?? source.congregacionNombre ?? "";
  const role = source.rol ?? source.role ?? "";

  const user = {
    id: source.id ?? source.usuarioId,
    nombre: source.nombre,
    apellido: source.apellido,
    email: source.email,
    telefono: source.telefono != null ? String(source.telefono) : "",
    alias: typeof alias === "string"
      ? alias
      : alias?.nombre ?? (alias == null ? "" : String(alias)),
    congregacionId: source.congregacionId ?? (typeof congregation === "object" ? congregation?.id : null),
    congregacion: typeof congregation === "string"
      ? congregation
      : congregation?.nombre ?? congregation?.name ?? "",
    rol: typeof role === "string" ? role : role?.nombre ?? role?.name ?? role?.authority ?? "",
  };

  const requiredStringFields = ["nombre", "apellido", "email", "congregacion", "rol"];
  const missingFields = requiredStringFields.filter(
    (field) => typeof user[field] !== "string" || !user[field].trim()
  );

  if (missingFields.length) {
    throw new Error(`La respuesta del servidor no incluye: ${missingFields.join(", ")}.`);
  }

  return user;
}
