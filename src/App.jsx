import React, { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import NotFound from "./pages/NotFound.jsx";
import AppLayout from "./layout/AppLayout.jsx";
import AdminInbox from "./pages/AdminInbox.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RequesterPage from "./pages/RequesterPage.jsx";
import WelcomePage from "./pages/WelcomePage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import StatisticsPage from "./pages/StatisticsPage.jsx";
import ProtectedRoute, { canManageExpenses } from "./routes/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import InstallAppPrompt from "./components/InstallAppPrompt.jsx";

function HomeRoute() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <WelcomePage />;
  return <Navigate to={canManageExpenses(user.rol) ? "/admin" : "/solicitante"} replace />;
}

export default function App() {
  const [notice, setNotice] = useState(null);
  const noticeId = useRef(0);
  const { user } = useAuth();

  const announce = useCallback((message, type = "success") => {
    if (!message) {
      setNotice(null);
      return;
    }

    noticeId.current += 1;
    setNotice({ id: noticeId.current, message, type });
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => {
      setNotice((current) => current?.id === notice.id ? null : current);
    }, notice.type === "error" ? 6000 : 3600);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  return (
    <>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout announce={announce} notice={notice} />}>
            <Route path="/solicitante" element={<RequesterPage user={user} announce={announce} />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute requiredRole="expense-manager" />}>
          <Route element={<AppLayout announce={announce} notice={notice} />}>
            <Route path="/admin" element={<AdminInbox user={user} announce={announce} />} />
            <Route path="/admin/estadisticas" element={<StatisticsPage />} />
            <Route element={<ProtectedRoute requiredRole="admin" />}>
              <Route path="/admin/usuarios" element={<AdminUsersPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <InstallAppPrompt />
    </>
  );
}
