import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";

import PageLayout from "./components/layout/PageLayout";
import PageLoadingScreen from "./components/layout/PageLoadingScreen";
import RoleRoute from "./components/layout/RoleRoute";
import LoginPage from "./pages/LoginPage";
import { getRouteLoader } from "./utils/routeLoaders";

const DashboardPage = lazy(getRouteLoader("/"));
const InventoryPage = lazy(getRouteLoader("/inventory"));
const EmployeesPage = lazy(getRouteLoader("/employees"));
const AnnouncementsPage = lazy(getRouteLoader("/announcements"));
const ScanActivityPage = lazy(getRouteLoader("/scan-activity"));
const DiagnosticsPage = lazy(getRouteLoader("/diagnostics"));
const SettingsPage = lazy(getRouteLoader("/settings"));

const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoadingScreen fullScreen />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <RoleRoute allowedRoles={["developer", "admin", "acting_admin"]}>
              <PageLayout />
            </RoleRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="scan-activity" element={<ScanActivityPage />} />
          <Route
            path="diagnostics"
            element={
              <RoleRoute allowedRoles={["developer", "admin"]}>
                <DiagnosticsPage />
              </RoleRoute>
            }
          />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
