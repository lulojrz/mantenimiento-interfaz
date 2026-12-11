import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
  UsersRound,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { canManageExpenses, isAdministrator } from "../routes/ProtectedRoute.jsx";
import Modal from "../components/Modal.jsx";
import Toast from "../components/Toast.jsx";
import { apiRequest } from "../services/apiClient.js";

export default function AppLayout({ announce, notice }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const notificationsFetchedAt = useRef(0);
  const isRequester = location.pathname.startsWith("/solicitante");
  const canSwitchMode = canManageExpenses(user.rol);
  const canManageUsers = isAdministrator(user.rol);
  const managementModeLabel = canManageUsers ? "Administrador" : "Tesorería";
  const fullName = `${user.nombre} ${user.apellido}`;
  const initials = `${user.nombre.charAt(0)}${user.apellido.charAt(0)}`.toLocaleUpperCase("es");

  const changeMode = (mode) => navigate(mode === "requester" ? "/solicitante" : "/admin");
  const closeSession = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    try {
      const response = await apiRequest("/notificaciones");
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.mensaje || "No se pudieron cargar las notificaciones.");
      setNotifications(Array.isArray(payload?.notificaciones) ? payload.notificaciones : []);
      setUnreadCount(Number(payload?.noLeidas ?? 0));
      notificationsFetchedAt.current = Date.now();
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications().catch((error) => {
      if (announce) announce(error.message || "No se pudieron cargar las notificaciones.", "error");
    });
  }, [loadNotifications, announce]);

  const markNotificationRead = async (notification) => {
    if (!notification.leida) {
      try {
        const response = await apiRequest(`/notificaciones/${encodeURIComponent(notification.id)}/leida`, { method: "PATCH" });
        if (!response.ok) throw new Error("No se pudo marcar la notificación como leída.");
        setNotifications((current) => current.filter((item) => item.id !== notification.id));
        setUnreadCount((count) => Math.max(0, count - 1));
        notificationsFetchedAt.current = Date.now();
      } catch (error) {
        if (announce) announce(error.message || "No se pudo actualizar la notificación.", "error");
        return;
      }
    }
    setNotificationsOpen(false);
    navigate(canSwitchMode ? "/admin" : "/solicitante");
  };

  const markAllNotificationsRead = async () => {
    try {
      const response = await apiRequest("/notificaciones/leidas", { method: "PATCH" });
      if (!response.ok) throw new Error("No se pudieron marcar las notificaciones como leídas.");
      setNotifications([]);
      setUnreadCount(0);
      notificationsFetchedAt.current = Date.now();
    } catch (error) {
      if (announce) announce(error.message || "No se pudieron actualizar las notificaciones.", "error");
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to={canSwitchMode ? "/admin" : "/solicitante"} aria-label="Salón, inicio">
          <span className="brand-mark"><Wallet size={19} strokeWidth={2.3} /></span>
          <span>salón<span className="brand-dot">.</span></span>
        </NavLink>
        <div className="workspace-label">ESPACIO DE TRABAJO</div>
        <div className="workspace-menu-wrap">
          <button
            type="button"
            className="workspace-switcher"
            aria-expanded={workspaceOpen}
            aria-controls="workspace-menu"
            onClick={() => setWorkspaceOpen((open) => !open)}
          >
            <span className="workspace-avatar">{user.congregacion.charAt(0).toLocaleUpperCase("es")}</span>
            <span className="workspace-copy"><strong>{user.congregacion}</strong><small>Administración de gastos</small></span>
            <ChevronDown size={16} className={`muted-icon${workspaceOpen ? " rotated" : ""}`} />
          </button>
          {workspaceOpen && (
            <div className="workspace-popover" id="workspace-menu">
              <span className="popover-kicker">ESPACIO ACTUAL</span>
              <strong>{user.congregacion}</strong>
              <p>Tu cuenta está vinculada a esta congregación.</p>
            </div>
          )}
        </div>

        <div className="nav-section-label">REEMBOLSOS</div>
        <nav className="main-nav" aria-label="Navegación principal">
          {isRequester ? (
            <NavLink to="/solicitante" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <Plus size={18} /><span>Nueva solicitud</span>
            </NavLink>
          ) : (
            <NavLink to="/admin" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <LayoutDashboard size={18} /><span>Bandeja de solicitudes</span>
            </NavLink>
          )}
          {!isRequester && canManageUsers && (
            <NavLink to="/admin/usuarios" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <UsersRound size={18} /><span>Administrar usuarios</span>
            </NavLink>
          )}
          {!isRequester && canSwitchMode && (
            <NavLink to="/admin/estadisticas" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <ChartNoAxesCombined size={18} /><span>Estadísticas</span>
            </NavLink>
          )}
          {isRequester ? (
            <a className="nav-link" href="#mis-solicitudes"><FileText size={18} /><span>Mis solicitudes</span></a>
          ) : (
            <a className="nav-link" href="#reportes"><LayoutDashboard size={18} /><span>Reportes</span></a>
          )}
        </nav>

        <div className="nav-section-label tools-label">TU CUENTA</div>
        <button className="nav-link" onClick={() => setProfileOpen(true)}>
          <UserRound size={18} /><span>Mi perfil</span>
        </button>
        <div className="sidebar-spacer" />
        <button className="profile-button" onClick={() => setProfileOpen(true)} aria-label={`Ver perfil de ${fullName}`}>
          <span className="profile-avatar">{initials}</span>
          <span className="workspace-copy"><strong>{fullName}</strong><small>{user.rol}</small></span>
          <UserRound size={15} className="muted-icon" />
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>{user.congregacion}</span><span className="breadcrumb-slash">/</span>
            <strong>{isRequester ? "Solicitante" : "Administración"}</strong>
          </div>
          <div className="topbar-actions">
            <div className="mode-switch" aria-label="Cambiar modo">
              {canSwitchMode && (
                <button className={!isRequester ? "selected" : ""} onClick={() => changeMode("admin")} aria-pressed={!isRequester}>
                  <ShieldCheck size={15} /><span>{managementModeLabel}</span>
                </button>
              )}
              {canSwitchMode ? (
                <button className={isRequester ? "selected" : ""} onClick={() => changeMode("requester")} aria-pressed={isRequester}>
                  <UserRound size={15} /><span>Solicitante</span>
                </button>
              ) : (
                <span className="mode-switch-label"><UserRound size={15} />Solicitante</span>
              )}
            </div>
            <span className="topbar-divider" />
            <button
              type="button"
              className="icon-button notification-button"
              aria-label={unreadCount ? `Notificaciones, ${unreadCount} sin leer` : "Notificaciones"}
              aria-expanded={notificationsOpen}
              aria-controls="notifications-menu"
              onClick={() => {
                const opening = !notificationsOpen;
                setNotificationsOpen(opening);
                setUserMenuOpen(false);
                if (opening && Date.now() - notificationsFetchedAt.current > 30000) {
                  loadNotifications().catch((error) => {
                    if (announce) announce(error.message || "No se pudieron cargar las notificaciones.", "error");
                  });
                }
              }}
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </button>
            {notificationsOpen && (
              <div className="topbar-popover notification-popover" id="notifications-menu">
                <div className="notification-heading">
                  <strong>Notificaciones</strong>
                  {unreadCount > 0 && <button type="button" onClick={markAllNotificationsRead}>Marcar todas leídas</button>}
                </div>
                {notificationsLoading ? (
                  <p>Cargando notificaciones...</p>
                ) : notifications.length ? (
                  <ul className="notification-list">
                    {notifications.map((notification) => (
                      <li key={notification.id}>
                        <button
                          type="button"
                          className={notification.leida ? "notification-item is-read" : "notification-item"}
                          onClick={() => markNotificationRead(notification)}
                        >
                          <strong>{notification.titulo}</strong>
                          <span>{notification.mensaje}</span>
                          <small>{notification.creadoEn ? new Date(notification.creadoEn).toLocaleString("es") : ""}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No tienes notificaciones nuevas.</p>
                )}
              </div>
            )}
            <button
              type="button"
              className="user-menu"
              aria-expanded={userMenuOpen}
              aria-controls="user-menu"
              onClick={() => {
                setUserMenuOpen((open) => !open);
                setNotificationsOpen(false);
              }}
            >
              <span className="profile-avatar small">{initials}</span><span>{fullName}</span><ChevronDown size={15} />
            </button>
            {userMenuOpen && (
              <div className="topbar-popover user-popover" id="user-menu">
                <div className="popover-user">
                  <span className="profile-avatar small">{initials}</span>
                  <span>
                    <strong>{fullName}</strong>
                    <small>{user.email}</small>
                    <small>Alias: {user.alias || "No asociado"}</small>
                  </span>
                </div>
                <button type="button" onClick={() => { setProfileOpen(true); setUserMenuOpen(false); }}>
                  <UserRound size={15} /> Mi perfil
                </button>
                <button type="button" className="logout-action" onClick={closeSession}>
                  <LogOut size={15} /> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="page-content workflow-content"><Outlet /></div>
      </main>
      {notice && <Toast key={notice.id} notice={notice} onClose={() => announce("")} />}
      {profileOpen && (
        <Modal onClose={() => setProfileOpen(false)} labelledBy="account-dialog-title" className="account-dialog">
            <div className="modal-heading">
              <div>
                <span className="modal-kicker">TU CUENTA</span>
                <h2 id="account-dialog-title">Mi perfil</h2>
                <p>Información asociada a tu cuenta.</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setProfileOpen(false)} aria-label="Cerrar perfil">
                <X size={18} />
              </button>
            </div>
            <div className="account-profile-heading">
              <span className="profile-avatar">{initials}</span>
              <span><strong>{fullName}</strong><small>{user.rol}</small></span>
            </div>
            <dl className="account-details">
              <div><dt>Correo electrónico</dt><dd>{user.email}</dd></div>
              <div><dt>Teléfono</dt><dd>{user.telefono || "No informado"}</dd></div>
              <div><dt>Alias asociado</dt><dd>{user.alias || "No asociado"}</dd></div>
              <div><dt>Congregación</dt><dd>{user.congregacion}</dd></div>
            </dl>
            <div className="account-dialog-actions">
              <button type="button" className="button button-secondary" onClick={() => setProfileOpen(false)}>Cerrar</button>
              <button type="button" className="button button-outline-danger" onClick={closeSession}>
                <LogOut size={15} /> Cerrar sesión
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}
