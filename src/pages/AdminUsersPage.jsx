import React, { useEffect, useMemo, useState } from "react";
import { Check, Edit3, Loader2, Save, Search, ShieldCheck, UserRound, UsersRound, X } from "lucide-react";
import EmptyState from "../components/EmptyState.jsx";
import PageHeading from "../components/PageHeading.jsx";
import { activarUsuario, actualizarUsuario, fetchUsuarios } from "../services/catalogoService.js";
import { useAuth } from "../context/AuthContext.jsx";

const EDITABLE_ROLES = [
  { value: "solicitante", label: "Solicitante" },
  { value: "tesorero_congregacion", label: "Tesorero de congregación" },
  { value: "auditor", label: "Auditor" },
  { value: "administrador", label: "Administrador" },
];

const USER_FILTERS = [
  { key: "all", label: "Todos" },
  { key: "inactive", label: "Pendientes de activar" },
  { key: "active", label: "Activos" },
];

function unwrapUsers(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.usuarios)) return payload.usuarios;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.usuarios)) return payload.data.usuarios;
  if (Array.isArray(payload?.data?.content)) return payload.data.content;
  throw new Error("La respuesta del servidor no contiene una lista de usuarios válida.");
}

function getActiveState(value) {
  if (value === true || value === 1 || value === "true") return true;
  if (value === false || value === 0 || value === "false") return false;
  return null;
}

function getUserName(user) {
  return `${user.nombre || ""} ${user.apellido || ""}`.trim() || "Usuario sin nombre";
}

function getUserRole(user) {
  const role = user.rol?.nombre ?? user.rol?.name ?? user.rol ?? "";
  return String(role).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingUserId, setLoadingUserId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingUserId, setSavingUserId] = useState(null);

  useEffect(() => {
    let isMounted = true;
    fetchUsuarios()
      .then((payload) => {
        if (isMounted) setUsers(unwrapUsers(payload));
      })
      .catch((loadError) => {
        if (isMounted) setError(loadError.message || "No se pudieron cargar los usuarios.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const activeCount = users.filter((user) => getActiveState(user.activo) === true).length;
  const inactiveCount = users.filter((user) => getActiveState(user.activo) === false).length;

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");
    return users.filter((user) => {
      const activeState = getActiveState(user.activo);
      if (activeFilter === "inactive" && activeState !== false) return false;
      if (activeFilter === "active" && activeState !== true) return false;
      if (!normalizedQuery) return true;
      const congregation = typeof user.congregacion === "object"
        ? user.congregacion?.nombre
        : user.congregacion;
      const searchable = [
        getUserName(user),
        user.email,
        user.telefono,
        user.alias ?? user.aliasHabitual ?? "",
        user.rol?.nombre ?? user.rol,
        congregation ?? user.congregacionNombre,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("es");
      return searchable.includes(normalizedQuery);
    });
  }, [users, activeFilter, query]);

  const handleActivate = async (user) => {
    const userId = user.id ?? user.usuarioId;
    if (userId == null) {
      setError("No se puede activar este usuario porque la respuesta no incluye su identificador.");
      return;
    }

    setLoadingUserId(userId);
    setError("");
    setNotice("");
    try {
      await activarUsuario(userId);
      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          (currentUser.id ?? currentUser.usuarioId) === userId
            ? { ...currentUser, activo: true }
            : currentUser
        )
      );
      setNotice(`La cuenta de ${getUserName(user)} quedó activa.`);
    } catch (activationError) {
      setError(activationError.message || "No se pudo activar el usuario.");
    } finally {
      setLoadingUserId(null);
    }
  };

  const openEditDialog = (user) => {
    setEditingUser(user);
    setEditForm({
      nombre: user.nombre ?? "",
      apellido: user.apellido ?? "",
      email: user.email ?? "",
      telefono: user.telefono ?? "",
      aliasHabitual: user.aliasHabitual ?? user.alias ?? "",
      rol: getUserRole(user),
    });
    setError("");
    setNotice("");
  };

  const closeEditDialog = () => {
    if (savingUserId !== null) return;
    setEditingUser(null);
    setEditForm(null);
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const userId = editingUser?.id ?? editingUser?.usuarioId;
    if (userId == null || !editForm) {
      setError("No se puede actualizar este usuario porque falta su identificador.");
      return;
    }

    setSavingUserId(userId);
    setError("");
    setNotice("");
    const changes = {
      nombre: editForm.nombre.trim(),
      apellido: editForm.apellido.trim(),
      email: editForm.email.trim(),
      telefono: editForm.telefono.trim(),
      aliasHabitual: editForm.aliasHabitual.trim(),
      rol: editForm.rol,
    };

    try {
      const updatedUser = await actualizarUsuario(userId, changes);
      setUsers((currentUsers) =>
        currentUsers.map((currentUserItem) =>
          (currentUserItem.id ?? currentUserItem.usuarioId) === userId
            ? { ...currentUserItem, ...updatedUser, ...changes }
            : currentUserItem
        )
      );
      setNotice(`Se actualizaron los datos de ${changes.nombre} ${changes.apellido}.`);
      setEditingUser(null);
      setEditForm(null);
    } catch (updateError) {
      setError(updateError.message || "No se pudo actualizar el usuario.");
    } finally {
      setSavingUserId(null);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="ADMINISTRACIÓN"
        title="Administrar usuarios"
        description="Consulta las cuentas registradas y activa el acceso de los solicitantes."
      />

      <section className="user-admin-summary">
        <div className="user-summary-card">
          <span className="user-summary-icon"><UsersRound size={18} /></span>
          <span><small>Usuarios registrados</small><strong>{users.length}</strong></span>
        </div>
        <div className="user-summary-card">
          <span className="user-summary-icon pending"><UserRound size={18} /></span>
          <span><small>Pendientes de activar</small><strong>{inactiveCount}</strong></span>
        </div>
        <div className="user-summary-card">
          <span className="user-summary-icon active"><ShieldCheck size={18} /></span>
          <span><small>Cuentas activas</small><strong>{activeCount}</strong></span>
        </div>
      </section>

      <section className="panel users-panel">
        <div className="users-panel-heading">
          <div>
            <h2>Cuentas del salón</h2>
            <p>Activa cuentas y administra roles y datos de contacto.</p>
          </div>
          <label className="users-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, correo o congregación"
              aria-label="Buscar usuarios"
            />
          </label>
        </div>

        <div className="request-tabs user-filter-tabs" role="tablist" aria-label="Filtrar usuarios">
          {USER_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeFilter === key}
              className={activeFilter === key ? "active" : ""}
              onClick={() => setActiveFilter(key)}
            >
              {label}
              {key === "inactive" && inactiveCount > 0 && <span>{inactiveCount}</span>}
            </button>
          ))}
        </div>

        {error && <p className="user-admin-error" role="alert">{error}</p>}
        {notice && <p className="user-admin-notice" role="status">{notice}</p>}

        {loading ? (
          <div className="empty-state">
            <Loader2 size={22} className="spinning" />
            <strong>Cargando usuarios...</strong>
          </div>
        ) : filteredUsers.length ? (
          <div className="table-scroll">
            <table className="users-table">
              <thead>
                <tr>
                  <th>USUARIO</th>
                  <th>ALIAS ASOCIADO</th>
                  <th>CONGREGACIÓN</th>
                  <th>ROL</th>
                  <th>ESTADO</th>
                  <th>ACCIÓN</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, index) => {
                  const userId = user.id ?? user.usuarioId;
                  const activeState = getActiveState(user.activo);
                  const congregation = typeof user.congregacion === "object"
                    ? user.congregacion?.nombre
                    : user.congregacion;
                  const role = user.rol?.nombre ?? user.rol ?? "—";
                  const isActivating = loadingUserId === userId;

                  return (
                    <tr key={userId ?? user.email ?? index}>
                      <td>
                        <div className="user-table-person">
                          <span className="profile-avatar user-table-avatar">
                            {getUserName(user).slice(0, 1).toLocaleUpperCase("es")}
                          </span>
                          <span><strong>{getUserName(user)}</strong><small>{user.email || "Sin correo"}</small></span>
                        </div>
                      </td>
                      <td>{user.alias ?? user.aliasHabitual ??  "—"}</td>
                      <td>{congregation || user.congregacionNombre || "—"}</td>
                      <td>{role}</td>
                      <td>
                        <span className={`user-state ${activeState === true ? "is-active" : activeState === false ? "is-inactive" : "is-unknown"}`}>
                          <i />
                          {activeState === true ? "Activo" : activeState === false ? "Pendiente" : "Desconocido"}
                        </span>
                      </td>
                      <td>
                        {activeState === false ? (
                          <button
                            type="button"
                            className="button button-primary user-activate-button"
                            onClick={() => handleActivate(user)}
                            disabled={isActivating || loadingUserId !== null}
                          >
                            {isActivating ? <Loader2 size={14} className="spinning" /> : <Check size={14} />}
                            {isActivating ? "Activando..." : "Activar"}
                          </button>
                        ) : null}
                        {String(userId) !== String(currentUser?.id) ? (
                          <button
                            type="button"
                            className="button button-secondary user-edit-button"
                            onClick={() => openEditDialog(user)}
                            disabled={loadingUserId !== null || savingUserId !== null}
                          >
                            <Edit3 size={13} /> Editar
                          </button>
                        ) : <span className="user-no-action">Tu cuenta</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={query ? "No encontramos usuarios" : "No hay usuarios en esta lista"}
            description={query ? "Prueba con otro término de búsqueda." : "Las cuentas registradas aparecerán aquí."}
          />
        )}
      </section>

      {editingUser && editForm && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && closeEditDialog()}>
          <section className="expense-modal user-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">ADMINISTRAR USUARIO</span>
                <h2 id="edit-user-title">Editar cuenta</h2>
                <p>Actualiza los datos de contacto o el rol de {getUserName(editingUser)}.</p>
              </div>
              <button type="button" className="icon-button" onClick={closeEditDialog} aria-label="Cerrar edición" disabled={savingUserId !== null}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="user-edit-grid">
                <label className="form-field">
                  Nombre
                  <input
                    value={editForm.nombre}
                    onChange={(event) => setEditForm((form) => ({ ...form, nombre: event.target.value }))}
                    required
                    disabled={savingUserId !== null}
                  />
                </label>
                <label className="form-field">
                  Apellido
                  <input
                    value={editForm.apellido}
                    onChange={(event) => setEditForm((form) => ({ ...form, apellido: event.target.value }))}
                    required
                    disabled={savingUserId !== null}
                  />
                </label>
                <label className="form-field user-edit-wide">
                  Correo electrónico
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(event) => setEditForm((form) => ({ ...form, email: event.target.value }))}
                    required
                    disabled={savingUserId !== null}
                  />
                </label>
                <label className="form-field">
                  Teléfono
                  <input
                    type="tel"
                    value={editForm.telefono}
                    onChange={(event) => setEditForm((form) => ({ ...form, telefono: event.target.value }))}
                    disabled={savingUserId !== null}
                  />
                </label>
                <label className="form-field">
                  Alias asociado
                  <input
                    value={editForm.aliasHabitual}
                    onChange={(event) => setEditForm((form) => ({ ...form, aliasHabitual: event.target.value }))}
                    disabled={savingUserId !== null}
                  />
                </label>
                <label className="form-field user-edit-wide">
                  Rol
                  <select
                    value={editForm.rol}
                    onChange={(event) => setEditForm((form) => ({ ...form, rol: event.target.value }))}
                    required
                    disabled={savingUserId !== null}
                  >
                    {EDITABLE_ROLES.map((role) => (
                      <option key={role.value} value={role.value}>{role.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              {error && <p className="user-admin-error" role="alert">{error}</p>}
              <div className="modal-actions user-edit-actions">
                <button type="button" className="button button-secondary" onClick={closeEditDialog} disabled={savingUserId !== null}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={savingUserId !== null}>
                  {savingUserId !== null ? <Loader2 size={14} className="spinning" /> : <Save size={14} />}
                  {savingUserId !== null ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
