import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";

import PageLayout from "./components/layout/PageLayout";
import RoleRoute from "./components/layout/RoleRoute";
import LoginPage from "./pages/LoginPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const InventoryPage = lazy(() => import("./pages/InventoryPage"));
const EmployeesPage = lazy(() => import("./pages/EmployeesPage"));
const AnnouncementsPage = lazy(() => import("./pages/AnnouncementsPage"));
const ScanActivityPage = lazy(() => import("./pages/ScanActivityPage"));
const DiagnosticsPage = lazy(() => import("./pages/DiagnosticsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

const RouteFallback = () => (
  <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-secondary)" }}>
    Loading view...
  </div>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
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
