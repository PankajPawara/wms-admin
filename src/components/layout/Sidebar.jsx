import React from "react";
import { NavLink } from "react-router-dom";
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
import "./layout.css";

const Sidebar = () => {
  const { user, logout } = useAuth();
  const canViewDiagnostics = ["developer", "admin"].includes(user?.role);

  const navItems = [
    { name: "Dashboard", path: "/", icon: <LayoutDashboard size={20} /> },
    { name: "Inventory", path: "/inventory", icon: <Package size={20} /> },
    { name: "Employees", path: "/employees", icon: <Users size={20} /> },
    { name: "Communications", path: "/announcements", icon: <Megaphone size={20} /> },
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
          >
            {item.icon}
            <span>{item.name}</span>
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
