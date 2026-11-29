import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Database, Clock, Activity, FileSpreadsheet, Loader2 } from "lucide-react";
import { getDiagnostics } from "../api/system.api";
import { formatDate } from "../utils/format";
import "../styles/pages.css";

const DiagnosticsPage = () => {
  const { data: res, isLoading } = useQuery({
    queryKey: ["systemDiagnostics"],
    queryFn: getDiagnostics,
  });

  const diag = res?.data || {};
  const cols = diag.collections || {};
  const active = diag.active_version || {};
  const uploads = diag.recent_imports || [];

  return (
    <div className="page-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>System &amp; Sync Diagnostics</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Admin &amp; Developer production diagnostics for database health, file uploads &amp; Render work-hours keep-alive
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="card" style={{ padding: "3rem", textAlign: "center" }}>
          <Loader2 size={24} className="spin" />
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-icon-wrapper green"><Database size={22} /></div>
              <div className="stat-content">
                <h3>MongoDB Status</h3>
                <div className="stat-value" style={{ fontSize: "1.25rem" }}>{diag.db_status || "unknown"}</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon-wrapper purple"><Activity size={22} /></div>
              <div className="stat-content">
                <h3>Server Uptime</h3>
                <div className="stat-value" style={{ fontSize: "1.25rem" }}>{Math.round((diag.uptime_seconds || 0) / 60)} min</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon-wrapper blue"><Clock size={22} /></div>
              <div className="stat-content">
                <h3>Keep-Alive Hours</h3>
                <div style={{ fontWeight: 600, marginTop: "4px" }}>08:30 – 21:30 IST (Mon–Sat)</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="stat-icon-wrapper orange"><FileSpreadsheet size={22} /></div>
              <div className="stat-content">
                <h3>Active Version</h3>
                <div className="stat-value" style={{ fontSize: "1.25rem" }}>{active.version || "v0"}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>{active.original_filename || active.file_name || "-"}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Collection Record Counts</h3>
            <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
              <div>Inventory: <strong>{cols.inventory ?? 0}</strong></div>
              <div>Users: <strong>{cols.users ?? 0}</strong></div>
              <div>Scan Events: <strong>{cols.scan_events ?? 0}</strong></div>
              <div>Announcements: <strong>{cols.announcements ?? 0}</strong></div>
              <div>File Uploads: <strong>{cols.inventory_imports ?? 0}</strong></div>
            </div>
          </div>

          <div className="card">
            <h3>Recent File Upload Jobs</h3>
            <table className="table">
              <thead>
                <tr><th>Filename</th><th>Import ID</th><th>Version</th><th>Status</th><th>Added / Changed / Unchanged</th><th>Timestamp</th></tr>
              </thead>
              <tbody>
                {uploads.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.original_filename}</strong></td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{u.import_id}</td>
                    <td>{u.target_version || u.source_version}</td>
                    <td><span className={`badge ${u.status === "committed" ? "badge-success" : "badge-danger"}`}>{u.status}</span></td>
                    <td>{u.summary?.added || 0} / {u.summary?.changed || 0} / {u.summary?.unchanged || 0}</td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiagnosticsPage;
