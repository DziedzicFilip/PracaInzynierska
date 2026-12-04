import { Navigate, Route, Routes } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout";
import { LoginPage } from "./pages/auth/LoginPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { CrudPage } from "./pages/CrudPage";
import { ModuleOverviewPage } from "./pages/ModuleOverviewPage";
import { useAuth } from "./context/AuthContext";
import { resources } from "./models/resources";

function ProtectedRoutes() {
  const { isAuthenticated, initializing } = useAuth();

  if (initializing) {
    return <div className="app-loading" role="status">Ładowanie aplikacji…</div>;
  }

  return isAuthenticated ? <MainLayout /> : <Navigate to="/login" replace />;
}

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route element={<ProtectedRoutes />}>
        <Route index element={<DashboardPage />} />
        <Route path="moduly/:moduleKey" element={<ModuleOverviewPage />} />
        {resources.map((resource) => (
          <Route
            key={resource.key}
            path={resource.path}
            element={<CrudPage resource={resource} />}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
