const routeImports = {
  "/": () => import("../pages/DashboardPage"),
  "/inventory": () => import("../pages/InventoryPage"),
  "/employees": () => import("../pages/EmployeesPage"),
  "/announcements": () => import("../pages/AnnouncementsPage"),
  "/scan-activity": () => import("../pages/ScanActivityPage"),
  "/diagnostics": () => import("../pages/DiagnosticsPage"),
  "/settings": () => import("../pages/SettingsPage"),
};

const prefetched = new Set();

export const getRouteLoader = (path) => routeImports[path] || routeImports["/"];

export const prefetchRoute = (path) => {
  const loader = routeImports[path];
  if (!loader || prefetched.has(path)) return;
  prefetched.add(path);
  loader().catch(() => {
    prefetched.delete(path);
  });
};

export const prefetchAllRoutes = () => {
  Object.keys(routeImports).forEach((path) => {
    prefetchRoute(path);
  });
};
