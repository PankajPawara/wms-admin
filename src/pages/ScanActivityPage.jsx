import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QrCode, Download, Loader2, Search } from "lucide-react";
import { getScanReport } from "../api/scans.api";
import api from "../api/axios";
import { formatDate } from "../utils/format";
import { useIstDayKey } from "../utils/istPeriod";
import { useToast } from "../hooks/useToast";
import "../styles/pages.css";

const ScanActivityPage = () => {
  const toast = useToast();
  const istDayKey = useIstDayKey();
  const [filters, setFilters] = useState({ employee_id: "", part_no: "", start_date: "", end_date: "" });

  const { data: res, isLoading } = useQuery({
    queryKey: ["scanActivityReport", istDayKey, filters],
    queryFn: () => getScanReport(filters),
    refetchInterval: 30000,
  });

  const report = res?.data || {};
  const kpis = report.kpis || { total_scans: 0, today_scans: 0, monthly_scans: 0, unique_parts_month: 0 };
  const byEmployee = report.scans_by_employee || [];
  const byPart = report.scans_by_part || [];
  const events = report.events || [];

  const handleExportCsv = async () => {
    try {
      const response = await api.get("/scans/export", { params: filters, responseType: "blob" });
      const blob = new Blob([response], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tulsi-spare-scan-activity.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e.message || "Export failed");
    }
  };

  return (
    <div className="page-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>Scan Activity &amp; Reports</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Warehouse-wide accepted scan analytics, top scanned parts &amp; employee totals
          </p>
        </div>
        <button className="btn btn-secondary" onClick={handleExportCsv}>
          <Download size={18} /> Export CSV
        </button>
      </div>

      <div className="stats-grid" style={{ marginBottom: "1.5rem" }}>
        <div className="card stat-card"><div className="stat-content"><h3>Total Accepted Scans</h3><div className="stat-value">{kpis.total_scans}</div></div></div>
        <div className="card stat-card"><div className="stat-content"><h3>Today&apos;s Scans</h3><div className="stat-value">{kpis.today_scans}</div></div></div>
        <div className="card stat-card"><div className="stat-content"><h3>This Month</h3><div className="stat-value">{kpis.monthly_scans}</div></div></div>
        <div className="card stat-card"><div className="stat-content"><h3>Unique Parts (Month)</h3><div className="stat-value">{kpis.unique_parts_month}</div></div></div>
      </div>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
          <div className="input-with-icon" style={{ width: "180px" }}>
            <Search size={16} className="input-icon" />
            <input
              className="input-field"
              placeholder="Employee ID..."
              value={filters.employee_id}
              onChange={(e) => setFilters({ ...filters, employee_id: e.target.value })}
            />
          </div>
          <input
            className="input-field"
            style={{ width: "180px" }}
            placeholder="Part No..."
            value={filters.part_no}
            onChange={(e) => setFilters({ ...filters, part_no: e.target.value })}
          />
          <input type="date" className="input-field" style={{ width: "160px" }} value={filters.start_date} onChange={(e) => setFilters({ ...filters, start_date: e.target.value })} />
          <input type="date" className="input-field" style={{ width: "160px" }} value={filters.end_date} onChange={(e) => setFilters({ ...filters, end_date: e.target.value })} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "1.5rem" }}>
        <div className="card">
          <h3>Scans by Employee</h3>
          {byEmployee.length === 0 ? <p style={{ color: "var(--color-text-secondary)" }}>No data yet.</p> : (
            <table className="table">
              <thead><tr><th>Employee</th><th>Accepted Scans</th></tr></thead>
              <tbody>
                {byEmployee.map((e) => (
                  <tr key={e.employee_id}>
                    <td>{e.employee_name || e.employee_id}</td>
                    <td><strong>{e.scans}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h3>Top Scanned Parts</h3>
          {byPart.length === 0 ? <p style={{ color: "var(--color-text-secondary)" }}>No data yet.</p> : (
            <table className="table">
              <thead><tr><th>Part No</th><th>Scans</th></tr></thead>
              <tbody>
                {byPart.map((p) => <tr key={p.part_no}><td>{p.part_no}</td><td><strong>{p.scans}</strong></td></tr>)}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Recent Scan Events</h3>
        {isLoading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}><Loader2 size={24} className="spin" /></div>
        ) : events.length === 0 ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-secondary)" }}>
            <QrCode size={28} style={{ opacity: 0.4, marginBottom: "0.5rem" }} />
            <div>No scan events recorded yet.</div>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Employee</th><th>Part No</th><th>Barcode</th><th>Status</th><th>Source</th><th>Scanned At</th></tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td>{ev.employee_code}</td>
                  <td><strong>{ev.part_no || "-"}</strong></td>
                  <td>{ev.barcode_value}</td>
                  <td><span className="badge badge-success">{ev.result_status}</span></td>
                  <td>{ev.lookup_source}</td>
                  <td>{formatDate(ev.scanned_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ScanActivityPage;
