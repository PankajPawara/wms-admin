import React from "react";
import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  Package,
  Megaphone,
  QrCode,
  Activity,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { getUnifiedCommunications } from "../../api/communications.api";
import { prefetchRoute } from "../../utils/routeLoaders";
import "./layout.css";

const Sidebar = () => {
  const { user, logout } = useAuth();
  const canViewDiagnostics = ["developer", "admin"].includes(user?.role);

  const { data: badgeRes } = useQuery({
    queryKey: ["adminBadgeSummary"],
    queryFn: () => getUnifiedCommunications({ limit: 15 }),
    refetchInterval: 20000,
  });

  const unreadCount = badgeRes?.data?.unread_count || 0;
  const pendingRequestsCount = badgeRes?.data?.pending_requests_count || 0;
  const commBadgeCount = pendingRequestsCount > 0 ? pendingRequestsCount : unreadCount;

  const navItems = [
    { name: "Dashboard", path: "/", icon: <LayoutDashboard size={20} /> },
    { name: "Inventory", path: "/inventory", icon: <Package size={20} /> },
    { name: "Employees", path: "/employees", icon: <Users size={20} /> },
    {
      name: "Communications",
      path: "/announcements",
      icon: <Megaphone size={20} />,
      badge: commBadgeCount,
      urgent: pendingRequestsCount > 0,
      badgeTitle:
        pendingRequestsCount > 0
          ? `${pendingRequestsCount} pending requests · ${unreadCount} unread`
          : `${unreadCount} unread notifications`,
    },
    { name: "Scan Activity", path: "/scan-activity", icon: <QrCode size={20} /> },
    ...(canViewDiagnostics
      ? [{ name: "Diagnostics", path: "/diagnostics", icon: <Activity size={20} /> }]
      : []),
    { name: "Settings", path: "/settings", icon: <Settings size={20} /> },
  ];

  return (
    <aside className="sidebar" aria-label="Admin Navigation">
      <div className="sidebar-brand">
        <div
          className="brand-icon"
          style={{
            backgroundColor: "#ffffff",
            padding: "4px",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <img
            src="/honda_logo.png"
            alt="Honda Tulsi Spare"
            style={{ width: "26px", height: "26px", objectFit: "contain" }}
          />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: "1.05rem", letterSpacing: "0.02em" }}>TULSI SPARE</h2>
          <span style={{ fontSize: "0.7rem", opacity: 0.78 }}>Admin Portal</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            title={item.badge > 0 ? item.badgeTitle : undefined}
            onMouseEnter={() => prefetchRoute(item.path)}
            onFocus={() => prefetchRoute(item.path)}
          >
            {item.icon}
            <span>{item.name}</span>
            {item.badge > 0 && (
              <span
                className={`nav-badge ${item.urgent ? "urgent" : "primary"}`}
                aria-label={item.badgeTitle}
              >
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button onClick={logout} className="nav-link logout-btn" type="button">
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
