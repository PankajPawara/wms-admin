import React, { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import PageLoadingScreen from "./PageLoadingScreen";
import { prefetchAllRoutes } from "../../utils/routeLoaders";

const PageLayout = () => {
  const location = useLocation();

  useEffect(() => {
    const timer = setTimeout(prefetchAllRoutes, 800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="layout-wrapper">
      <Sidebar />
      <div className="main-content">
        <Header />
        <main className="page-content">
          <Suspense key={location.pathname} fallback={<PageLoadingScreen />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default PageLayout;
