import React, { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  Package,
  QrCode,
  Users,
  Wifi,
  FileSpreadsheet,
  Upload,
  Plus,
  Megaphone,
  Clock,
  X,
  CheckCircle2,
  AlertTriangle,
  Inbox,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getSystemInfo } from "../api/system.api";
import {
  getInventoryVersion,
  getUploadHistory,
  validateInventoryUpload,
  confirmInventoryUpload,
} from "../api/inventory.api";
import { getUserPresence } from "../api/users.api";
import { getScanReport } from "../api/scans.api";
import { getAdminAnnouncements } from "../api/announcements.api";
import { getUnifiedCommunications } from "../api/communications.api";
import { formatTimeAgo, formatDate } from "../utils/format";
import { useIstDayKey } from "../utils/istPeriod";
import { useToast } from "../hooks/useToast";
import "../styles/pages.css";

const DashboardPage = () => {
  const toast = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const [pendingFile, setPendingFile] = useState(null);
  const [stagedValidation, setStagedValidation] = useState(null);
  const [uploadMode, setUploadMode] = useState("smart");

  const validateMutation = useMutation({
    mutationFn: validateInventoryUpload,
    onSuccess: (res) => {
      setStagedValidation(res.data);
      toast.success("File validated! Review the diff summary before confirming upload.");
    },
    onError: (err) => {
      const details = err.errors?.length ? ` (${err.errors[0]})` : "";
      toast.error(`${err.message || "File validation failed"}${details}`);
      setPendingFile(null);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: confirmInventoryUpload,
    onSuccess: (res) => {
      toast.success(`File "${res.data?.original_filename}" uploaded (${res.data?.version?.version})!`);
      setPendingFile(null);
      setStagedValidation(null);
      queryClient.invalidateQueries({ queryKey: ["inventoryVersion"] });
      queryClient.invalidateQueries({ queryKey: ["uploadHistory"] });
      queryClient.invalidateQueries({ queryKey: ["systemInfo"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: (err) => {
      toast.error(err.message || "Upload confirmation failed; previous inventory preserved.");
    },
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      setStagedValidation(null);
      e.target.value = "";
    }
  };

  const istDayKey = useIstDayKey();
  const { data: systemRes } = useQuery({ queryKey: ["systemInfo"], queryFn: getSystemInfo });
  const { data: invRes } = useQuery({ queryKey: ["inventoryVersion"], queryFn: getInventoryVersion });
  const { data: uploadsRes } = useQuery({ queryKey: ["uploadHistory"], queryFn: () => getUploadHistory(5) });
  const { data: presenceRes } = useQuery({ queryKey: ["userPresence"], queryFn: getUserPresence, refetchInterval: 30000 });
  const { data: scanRes } = useQuery({ queryKey: ["scanReport", istDayKey], queryFn: () => getScanReport({ limit: 10 }), refetchInterval: 30000 });
  const { data: noticeRes } = useQuery({ queryKey: ["adminAnnouncements"], queryFn: () => getAdminAnnouncements() });
  const { data: badgeRes } = useQuery({
    queryKey: ["adminBadgeSummary"],
    queryFn: () => getUnifiedCommunications({ limit: 15 }),
    refetchInterval: 20000,
  });

  const pendingRequestsCount = badgeRes?.data?.pending_requests_count || 0;
  const unreadNotifCount = badgeRes?.data?.unread_count || 0;

  const totalInventory = invRes?.data?.total_products || 0;
  const activeVersion = invRes?.data?.version || "v0";
  const activeFilename = invRes?.data?.original_filename || "No file uploaded yet";
  const lastUpdatedDate = invRes?.data?.imported_at;

  const activeUsers = presenceRes?.data?.active || 0;
  const onlineNow = presenceRes?.data?.onlineNow || 0;

  const scanKpis = scanRes?.data?.kpis || { today_scans: 0, monthly_scans: 0, unique_parts_month: 0 };
  const dailyTrend = scanRes?.data?.daily_trend || [];
  const recentUploads = uploadsRes?.data?.items || [];
  const recentNotices = (noticeRes?.data?.items || []).slice(0, 4);
  const recentActivity = (systemRes?.data?.recent_activity || []).slice(0, 5);

  return (
    <div className="dashboard-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>TULSI SPARE Dashboard</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Warehouse Barcode Lookup, Inventory Files & Employee Activity
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: "none" }}
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
          />
          <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} />
            Upload Excel File
          </button>
          <button className="btn btn-secondary" onClick={() => navigate("/employees")}>
            <Plus size={18} />
            Add Employee
          </button>
          <button className="btn btn-secondary" onClick={() => navigate("/announcements")}>
            <Megaphone size={18} />
            Create Notice
          </button>
        </div>
      </div>

      {(pendingRequestsCount > 0 || unreadNotifCount > 0) && (
        <div
          className="card"
          style={{
            marginBottom: "1.25rem",
            padding: "0.95rem 1.25rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            backgroundColor: pendingRequestsCount > 0 ? "#fff1f2" : "#f5f3ff",
            border: pendingRequestsCount > 0 ? "1px solid #fecdd3" : "1px solid #ddd6fe",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: pendingRequestsCount > 0 ? "#ffe4e6" : "#ede9fe",
                color: pendingRequestsCount > 0 ? "#e11d48" : "#7c3aed",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Inbox size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.92rem", color: "#111827" }}>
                {pendingRequestsCount > 0
                  ? `${pendingRequestsCount} Employee ${pendingRequestsCount === 1 ? "Request" : "Requests"} awaiting action`
                  : `${unreadNotifCount} unread ${unreadNotifCount === 1 ? "notification" : "notifications"}`}
              </div>
              <div style={{ fontSize: "0.78rem", color: "#4b5563" }}>
                {unreadNotifCount > 0
                  ? `${unreadNotifCount} total unread items in Communication Center`
                  : "Review and respond to staff requests from the Communication Center"}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              navigate(
                pendingRequestsCount > 0 ? "/announcements?tab=requests" : "/announcements"
              )
            }
          >
            {pendingRequestsCount > 0 ? "Review Requests" : "Open Communications"}
          </button>
        </div>
      )}

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-icon-wrapper purple">
            <Package size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Parts</h3>
            <div className="stat-value">{totalInventory.toLocaleString()}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", marginTop: "4px" }}>
              Version: <strong>{activeVersion}</strong>
            </div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper green">
            <Wifi size={24} />
          </div>
          <div className="stat-content">
            <h3>Online Now / Active</h3>
            <div className="stat-value">
              {onlineNow} <span style={{ fontSize: "1rem", fontWeight: 500, color: "var(--color-text-secondary)" }}>/ {activeUsers}</span>
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", marginTop: "4px" }}>
              Active 5m heartbeat window
            </div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper blue">
            <QrCode size={24} />
          </div>
          <div className="stat-content">
            <h3>Scans Today</h3>
            <div className="stat-value">{scanKpis.today_scans.toLocaleString()}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", marginTop: "4px" }}>
              Monthly: <strong>{scanKpis.monthly_scans.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        <div className="card stat-card">
          <div className="stat-icon-wrapper orange">
            <FileSpreadsheet size={24} />
          </div>
          <div className="stat-content">
            <h3>Active Inventory File</h3>
            <div style={{ fontSize: "0.95rem", fontWeight: 700, wordBreak: "break-word", marginTop: "4px" }}>
              {activeFilename}
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", marginTop: "4px" }}>
              {lastUpdatedDate ? `Uploaded: ${formatDate(lastUpdatedDate)}` : "No upload recorded"}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="card chart-card">
          <h3>Daily Scan Activity (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={dailyTrend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.75} />
                  <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "var(--shadow-md)" }} />
              <Area type="monotone" dataKey="scans" stroke="var(--color-primary)" fillOpacity={1} fill="url(#colorScans)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-card">
          <h3>Recent File Uploads & Notices</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {recentUploads.slice(0, 3).map((u) => (
              <div key={u._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "0.5rem" }}>
                <div>
                  <div style={{ fontSize: "0.875rem", fontWeight: 600 }}>{u.original_filename}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                    {u.target_version || u.source_version} · +{u.summary?.added || 0} added, {u.summary?.changed || 0} changed · {formatTimeAgo(u.createdAt)}
                  </div>
                </div>
                <span className={`badge ${u.status === "committed" ? "badge-success" : u.status === "failed" ? "badge-danger" : "badge-info"}`}>
                  {u.status}
                </span>
              </div>
            ))}
            {recentNotices.slice(0, 2).map((n) => (
              <div key={n._id} style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <Megaphone size={16} color="var(--color-primary)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                    {n.category} · {n.status} · {formatTimeAgo(n.createdAt)}
                  </div>
                </div>
              </div>
            ))}
            {recentUploads.length === 0 && recentActivity.map((act) => (
              <div key={act._id} style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <Clock size={16} />
                <div style={{ fontSize: "0.85rem" }}>{act.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two-step Validate & Confirm Upload Excel File Modal */}
      {pendingFile &&
        createPortal(
          <div
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(0,0,0,0.45)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 1100,
              padding: "1rem",
            }}
          >
            <div className="card" style={{ width: "480px", maxWidth: "100%", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Upload Inventory Excel File</h2>
                <button
                  className="icon-btn"
                  type="button"
                  onClick={() => {
                    setPendingFile(null);
                    setStagedValidation(null);
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: "0.75rem", borderRadius: "8px", backgroundColor: "var(--color-bg)", marginBottom: "1rem" }}>
                <div style={{ fontWeight: 600 }}>{pendingFile.name}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                  Size: {(pendingFile.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>

              {!stagedValidation ? (
                <>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text-secondary)", marginBottom: "1.25rem", lineHeight: 1.5 }}>
                    Step 1 validates all rows in staging and calculates exact changes before touching the active database. Missing or &quot;LOCATION NOT DEFINED&quot; entries are automatically normalized to <strong>NN</strong>.
                  </p>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPendingFile(null)}>
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={validateMutation.isPending}
                      onClick={() => validateMutation.mutate(pendingFile)}
                    >
                      {validateMutation.isPending ? "Validating File..." : "Validate File"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "1rem", fontSize: "0.85rem" }}>
                    <div style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "#ecfdf5", color: "#065f46" }}>
                      <CheckCircle2 size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                      Added: <strong>{stagedValidation.summary.added}</strong>
                    </div>
                    <div style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "#eff6ff", color: "#1e40af" }}>
                      Changed: <strong>{stagedValidation.summary.changed}</strong>
                    </div>
                    <div style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "var(--color-bg)" }}>
                      Unchanged (skipped): <strong>{stagedValidation.summary.unchanged}</strong>
                    </div>
                    <div style={{ padding: "0.5rem", borderRadius: "6px", backgroundColor: "#fffbeb", color: "#92400e" }}>
                      <AlertTriangle size={14} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                      Not in file: <strong>{stagedValidation.summary.removed}</strong>
                    </div>
                  </div>

                  <div style={{ marginBottom: "1rem", fontSize: "0.875rem" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4rem", cursor: "pointer" }}>
                      <input type="radio" name="uploadMode" checked={uploadMode === "smart"} onChange={() => setUploadMode("smart")} />
                      <span><strong>Smart Update (Recommended)</strong> — Only write added &amp; changed rows</span>
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                      <input type="radio" name="uploadMode" checked={uploadMode === "full_replace"} onChange={() => setUploadMode("full_replace")} />
                      <span><strong>Full Snapshot Replace</strong> — Also remove {stagedValidation.summary.removed} missing parts</span>
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      className="btn btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setPendingFile(null);
                        setStagedValidation(null);
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={confirmMutation.isPending}
                      onClick={() =>
                        confirmMutation.mutate({
                          import_id: stagedValidation.import_id,
                          mode: uploadMode,
                        })
                      }
                    >
                      {confirmMutation.isPending ? "Uploading..." : "Confirm & Upload"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default DashboardPage;
