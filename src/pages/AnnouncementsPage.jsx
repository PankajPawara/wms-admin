import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pin,
  Archive,
  Send,
  Edit2,
  X,
  Loader2,
  Clock,
  Ban,
  Users,
  Lock,
  MessageSquare,
} from "lucide-react";
import {
  getAdminAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  cancelAnnouncement,
  archiveAnnouncement,
  resendAnnouncementPush,
} from "../api/announcements.api";
import { getAdminRequests, getRequestById, respondToRequest } from "../api/communications.api";
import { getUsers } from "../api/users.api";
import { formatDate, formatTimeAgo } from "../utils/format";
import {
  getCategoryMeta,
  getPriorityMeta,
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_CONFIG,
} from "../utils/communicationStyles";
import { useToast } from "../hooks/useToast";
import "../styles/pages.css";

const toLocalDatetimeInputValue = (isoOrDate) => {
  if (!isoOrDate) return "";
  const dt = new Date(isoOrDate);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
};

const AnnouncementsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get("tab") === "requests" ? "requests" : "communications";
  const initialReqId = searchParams.get("requestId") || null;

  const [activeTab, setActiveTab] = useState(initialTab); // 'communications' | 'requests'
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");

  const [reqStatusFilter, setReqStatusFilter] = useState("");
  const [reqTypeFilter, setReqTypeFilter] = useState("");
  const [reqSearch, setReqSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    title: "",
    body: "",
    category: "announcement",
    priority: "normal",
    visibility: "public",
    recipient_id: "",
    is_pinned: false,
    publish_mode: "now", // 'now' | 'schedule' | 'draft'
    publish_at_local: "",
    expires_at_local: "",
    event_start_local: "",
    event_end_local: "",
    send_push: true,
  });

  const [activeRequestId, setActiveRequestId] = useState(initialReqId);
  const [replyMessage, setReplyMessage] = useState("");
  const [replyStatus, setReplyStatus] = useState("responded");
  const [approveResetPass, setApproveResetPass] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    const reqParam = searchParams.get("requestId");
    if (tabParam === "requests") {
      setActiveTab("requests");
    }
    if (reqParam) {
      setActiveTab("requests");
      setActiveRequestId(reqParam);
    }
  }, [searchParams]);

  const { data: res, isLoading } = useQuery({
    queryKey: ["adminAnnouncements", statusFilter, categoryFilter, priorityFilter, visibilityFilter],
    queryFn: () =>
      getAdminAnnouncements({
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter,
        visibility: visibilityFilter,
      }),
  });

  const { data: usersRes } = useQuery({
    queryKey: ["adminUsersDropdown"],
    queryFn: () => getUsers({ limit: 200 }),
  });

  const { data: reqRes, isLoading: reqLoading } = useQuery({
    queryKey: ["adminRequests", reqStatusFilter, reqTypeFilter, reqSearch],
    queryFn: () =>
      getAdminRequests({
        status: reqStatusFilter,
        request_type: reqTypeFilter,
        q: reqSearch,
      }),
    refetchInterval: 20000,
  });

  const { data: reqDetailRes, isLoading: reqDetailLoading } = useQuery({
    queryKey: ["adminRequestDetail", activeRequestId],
    queryFn: () => getRequestById(activeRequestId),
    enabled: Boolean(activeRequestId),
  });

  const items = res?.data?.items || [];
  const employees = (usersRes?.data?.items || usersRes?.data?.users || []).filter(
    (u) => u.status !== "inactive"
  );
  const requestItems = reqRes?.data?.items || [];
  const pendingReqCount = reqRes?.data?.pending_count ?? requestItems.filter((r) => ["new", "in_review"].includes(r.status)).length;
  const unreadReqCount = reqRes?.data?.unread_count ?? requestItems.filter((r) => !r.is_read).length;
  const tabReqBadgeCount = pendingReqCount > 0 ? pendingReqCount : unreadReqCount;
  const activeRequest = reqDetailRes?.data?.item || null;

  useEffect(() => {
    if (activeRequest?._id) {
      queryClient.invalidateQueries({ queryKey: ["adminBadgeSummary"] });
      queryClient.invalidateQueries({ queryKey: ["adminRequests"] });
    }
  }, [activeRequest?._id, queryClient]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["adminAnnouncements"] });
    queryClient.invalidateQueries({ queryKey: ["adminRequests"] });
    queryClient.invalidateQueries({ queryKey: ["adminRequestDetail"] });
    queryClient.invalidateQueries({ queryKey: ["adminBadgeSummary"] });
  };

  const createMut = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      toast.success(
        form.publish_mode === "schedule"
          ? "Communication scheduled successfully"
          : form.publish_mode === "draft"
            ? "Saved as draft"
            : "Communication published"
      );
      setShowModal(false);
      invalidateAll();
    },
    onError: (e) => toast.error(e.message || "Failed to save communication"),
  });

  const updateMut = useMutation({
    mutationFn: updateAnnouncement,
    onSuccess: () => {
      toast.success("Communication updated");
      setShowModal(false);
      setEditingItem(null);
      invalidateAll();
    },
    onError: (e) => toast.error(e.message || "Update failed"),
  });

  const publishMut = useMutation({
    mutationFn: publishAnnouncement,
    onSuccess: () => {
      toast.success("Communication published");
      invalidateAll();
    },
  });

  const cancelMut = useMutation({
    mutationFn: cancelAnnouncement,
    onSuccess: () => {
      toast.success("Scheduled communication cancelled");
      invalidateAll();
    },
    onError: (e) => toast.error(e.message || "Failed to cancel"),
  });

  const archiveMut = useMutation({
    mutationFn: archiveAnnouncement,
    onSuccess: () => {
      toast.success("Archived");
      invalidateAll();
    },
  });

  const pushMut = useMutation({
    mutationFn: resendAnnouncementPush,
    onSuccess: () => toast.success("Push notification sent"),
    onError: (e) => toast.error(e.message || "Push send failed"),
  });

  const respondMut = useMutation({
    mutationFn: respondToRequest,
    onSuccess: () => {
      toast.success("Request updated and employee notified");
      setReplyMessage("");
      setApproveResetPass(false);
      invalidateAll();
    },
    onError: (e) => toast.error(e.message || "Failed to respond"),
  });

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      title: "",
      body: "",
      category: "announcement",
      priority: "normal",
      visibility: "public",
      recipient_id: "",
      is_pinned: false,
      publish_mode: "now",
      publish_at_local: "",
      expires_at_local: "",
      event_start_local: "",
      event_end_local: "",
      send_push: true,
    });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      body: item.body,
      category: item.category === "location" ? "update" : item.category || "announcement",
      priority: item.priority === "important" ? "high" : item.priority || "normal",
      visibility: item.visibility || "public",
      recipient_id: item.recipient_id?._id || item.recipient_id || "",
      is_pinned: Boolean(item.is_pinned),
      publish_mode:
        item.status === "scheduled" ? "schedule" : item.status === "published" ? "now" : "draft",
      publish_at_local: toLocalDatetimeInputValue(item.publish_at),
      expires_at_local: toLocalDatetimeInputValue(item.expires_at),
      event_start_local: toLocalDatetimeInputValue(item.event_start_at),
      event_end_local: toLocalDatetimeInputValue(item.event_end_at),
      send_push: Boolean(item.send_push),
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (form.visibility === "personal" && !form.recipient_id) {
      toast.error("Select a recipient employee for personal communication.");
      return;
    }

    if (form.publish_mode === "schedule") {
      if (!form.publish_at_local) {
        toast.error("Select publish date & time for scheduling.");
        return;
      }
      const scheduledDt = new Date(form.publish_at_local);
      if (scheduledDt.getTime() <= Date.now()) {
        toast.error("Scheduled date & time must be in the future.");
        return;
      }
    }

    const payload = {
      title: form.title.trim(),
      body: form.body.trim(),
      category: form.category,
      priority: form.priority,
      visibility: form.visibility,
      recipient_id: form.visibility === "personal" ? form.recipient_id : null,
      is_pinned: form.is_pinned,
      publish_mode: form.publish_mode,
      publish_now: form.publish_mode === "now",
      schedule_for_later: form.publish_mode === "schedule",
      publish_at: form.publish_mode === "schedule" && form.publish_at_local
        ? new Date(form.publish_at_local).toISOString()
        : null,
      expires_at: form.expires_at_local ? new Date(form.expires_at_local).toISOString() : null,
      event_start_at:
        form.category === "event" && form.event_start_local
          ? new Date(form.event_start_local).toISOString()
          : null,
      event_end_at:
        form.category === "event" && form.event_end_local
          ? new Date(form.event_end_local).toISOString()
          : null,
      send_push: form.send_push,
    };

    if (editingItem) {
      updateMut.mutate({ id: editingItem._id, data: payload });
    } else {
      createMut.mutate(payload);
    }
  };

  return (
    <div className="page-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>Communication Center</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Compose public/personal announcements, notices, updates & events, manage schedules, and respond to employee requests
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} />
          New Communication
        </button>
      </div>

      {/* Primary Center Tabs */}
      <div style={{ display: "flex", gap: "0.65rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        <button
          type="button"
          className={`btn ${activeTab === "communications" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => {
            setActiveTab("communications");
            setSearchParams({});
          }}
        >
          Communications & Schedules
        </button>
        <button
          type="button"
          className={`btn ${activeTab === "requests" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => {
            setActiveTab("requests");
            setSearchParams({ tab: "requests" });
          }}
          style={{ position: "relative" }}
        >
          <MessageSquare size={16} />
          Employee Requests Inbox
          {tabReqBadgeCount > 0 && (
            <span
              style={{
                marginLeft: "0.35rem",
                minWidth: "20px",
                height: "20px",
                padding: "0 6px",
                borderRadius: "999px",
                backgroundColor: activeTab === "requests" ? "#ffffff" : "#e11d48",
                color: activeTab === "requests" ? "var(--color-primary)" : "#ffffff",
                fontSize: "0.72rem",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                lineHeight: 1,
              }}
            >
              {tabReqBadgeCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === "communications" ? (
        <div className="card">
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
            {[
              { label: "All", value: "" },
              { label: "Published", value: "published" },
              { label: "Scheduled", value: "scheduled" },
              { label: "Drafts", value: "draft" },
              { label: "Cancelled", value: "cancelled" },
              { label: "Archived", value: "archived" },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                className={`btn ${statusFilter === tab.value ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setStatusFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.65rem", marginBottom: "1.25rem" }}>
            <select className="input-field" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category">
              <option value="">All Categories</option>
              <option value="announcement">Announcement</option>
              <option value="notice">Notice</option>
              <option value="update">Update</option>
              <option value="event">Event</option>
            </select>
            <select className="input-field" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <select className="input-field" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value)} aria-label="Filter by audience">
              <option value="">All Audiences</option>
              <option value="public">Public (All Staff)</option>
              <option value="personal">Personal (Direct)</option>
            </select>
          </div>

          {isLoading ? (
            <div style={{ padding: "2rem", textAlign: "center" }}>
              <Loader2 size={24} className="spin" />
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-secondary)" }}>
              No communications match the selected filters.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {items.map((item) => {
                const catMeta = getCategoryMeta(item.category);
                const prioMeta = getPriorityMeta(item.priority);
                const CatIcon = catMeta.icon;
                const PrioIcon = prioMeta.icon;
                const isPersonal = item.visibility === "personal";

                return (
                  <div
                    key={item._id}
                    style={{
                      padding: "1rem",
                      borderRadius: "10px",
                      border: `1px solid ${item.is_pinned ? catMeta.border : "var(--color-border)"}`,
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "1rem",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "250px" }}>
                      <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.4rem" }}>
                        <span
                          className="badge"
                          style={{ backgroundColor: catMeta.bg, color: catMeta.fg, display: "inline-flex", alignItems: "center", gap: "4px" }}
                        >
                          <CatIcon size={12} /> {catMeta.label}
                        </span>
                        <span
                          className="badge"
                          style={{ backgroundColor: prioMeta.bg, color: prioMeta.fg, display: "inline-flex", alignItems: "center", gap: "4px" }}
                        >
                          <PrioIcon size={12} /> {prioMeta.label}
                        </span>
                        <span className={`badge ${item.status === "published" ? "badge-success" : item.status === "scheduled" ? "badge-info" : item.status === "cancelled" || item.status === "archived" ? "badge-danger" : "badge-warning"}`}>
                          {item.status}
                        </span>
                        <span className="badge" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          {isPersonal ? <Lock size={11} /> : <Users size={11} />}
                          {isPersonal
                            ? `Personal: ${item.recipient_id?.name || "Employee"} (${item.recipient_id?.employee_id || ""})`
                            : "Public"}
                        </span>
                        {item.is_pinned && (
                          <span className="badge badge-info">
                            <Pin size={12} /> Pinned
                          </span>
                        )}
                      </div>

                      <strong style={{ fontSize: "1rem" }}>{item.title}</strong>
                      <p style={{ margin: "0.3rem 0 0.5rem", fontSize: "0.875rem", color: "var(--color-text-secondary)", whiteSpace: "pre-line" }}>
                        {item.body}
                      </p>

                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                        <span>By {item.created_by?.name || "Admin"}</span>
                        <span>Created {formatTimeAgo(item.createdAt)}</span>
                        {item.status === "scheduled" && item.publish_at && (
                          <span style={{ color: "#2563eb", fontWeight: 600 }}>
                            <Clock size={12} style={{ verticalAlign: "text-bottom" }} /> Scheduled for {formatDate(item.publish_at)}
                          </span>
                        )}
                        {item.published_at && <span>Published {formatDate(item.published_at)}</span>}
                        {item.event_start_at && <span>Event: {formatDate(item.event_start_at)}</span>}
                        {item.expires_at && <span>Expires: {formatDate(item.expires_at)}</span>}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {["draft", "scheduled", "published"].includes(item.status) && (
                        <button className="btn btn-secondary" onClick={() => openEdit(item)} title="Edit">
                          <Edit2 size={14} /> Edit
                        </button>
                      )}
                      {["draft", "scheduled"].includes(item.status) && (
                        <button
                          className="btn btn-primary"
                          onClick={() => publishMut.mutate({ id: item._id, send_push: true })}
                        >
                          Publish Now
                        </button>
                      )}
                      {item.status === "scheduled" && (
                        <button
                          className="btn btn-secondary"
                          onClick={() => cancelMut.mutate(item._id)}
                          title="Cancel scheduled publish"
                        >
                          <Ban size={14} /> Cancel Schedule
                        </button>
                      )}
                      {item.status === "published" && item.visibility === "public" && (
                        <button
                          className="btn btn-secondary"
                          disabled={pushMut.isPending}
                          onClick={() => pushMut.mutate(item._id)}
                        >
                          <Send size={14} /> Send Push
                        </button>
                      )}
                      {item.status !== "archived" && item.status !== "cancelled" && (
                        <button className="btn btn-secondary" onClick={() => archiveMut.mutate(item._id)}>
                          <Archive size={14} /> Archive
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.65rem", marginBottom: "1.25rem" }}>
            <input
              className="input-field"
              placeholder="Search REQ ID or subject..."
              value={reqSearch}
              onChange={(e) => setReqSearch(e.target.value)}
            />
            <select className="input-field" value={reqStatusFilter} onChange={(e) => setReqStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="new">New</option>
              <option value="in_review">In Review</option>
              <option value="responded">Responded</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select className="input-field" value={reqTypeFilter} onChange={(e) => setReqTypeFilter(e.target.value)}>
              <option value="">All Request Types</option>
              <option value="leave">Leave</option>
              <option value="half_day">Half Day</option>
              <option value="attendance_query">Attendance Discrepancy</option>
              <option value="payout_query">Payout Discrepancy</option>
              <option value="password_reset">Password Reset</option>
              <option value="general">General</option>
            </select>
          </div>

          {reqLoading ? (
            <div style={{ padding: "2rem", textAlign: "center" }}>
              <Loader2 size={24} className="spin" />
            </div>
          ) : requestItems.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-secondary)" }}>
              No employee requests found.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {requestItems.map((req) => {
                const st = REQUEST_STATUS_CONFIG[req.status] || REQUEST_STATUS_CONFIG.new;
                const prio = getPriorityMeta(req.priority);
                return (
                  <div
                    key={req._id}
                    style={{
                      padding: "1rem",
                      borderRadius: "10px",
                      border: !req.is_read
                        ? "1.5px solid var(--color-primary)"
                        : "1px solid var(--color-border)",
                      backgroundColor: !req.is_read
                        ? "rgba(124, 58, 237, 0.04)"
                        : "transparent",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "1rem",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "250px" }}>
                      <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center", marginBottom: "0.3rem" }}>
                        {!req.is_read && (
                          <span className="badge" style={{ backgroundColor: "#e11d48", color: "#ffffff" }}>
                            NEW
                          </span>
                        )}
                        <span className="badge" style={{ backgroundColor: st.bg, color: st.fg }}>
                          {st.label}
                        </span>
                        <span className="badge" style={{ backgroundColor: "#ffe4e6", color: "#e11d48" }}>
                          {REQUEST_TYPE_LABELS[req.request_type] || req.request_type}
                        </span>
                        <span className="badge" style={{ backgroundColor: prio.bg, color: prio.fg }}>
                          {prio.label}
                        </span>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-text-secondary)" }}>
                          {req.request_code}
                        </span>
                      </div>
                      <strong style={{ fontSize: "0.975rem" }}>{req.subject}</strong>
                      <p style={{ margin: "0.25rem 0 0.4rem", fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
                        {req.message}
                      </p>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                        From {req.sender_id?.name || "Employee"} ({req.sender_id?.employee_id || ""})
                        {req.attendance_date ? ` · Date: ${req.attendance_date}` : ""}
                        {` · ${formatDate(req.updatedAt || req.createdAt)}`}
                      </div>
                    </div>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setActiveRequestId(req._id);
                        setReplyStatus(req.status === "new" ? "responded" : req.status);
                        setReplyMessage("");
                        setApproveResetPass(false);
                      }}
                    >
                      Open / Respond
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Unified Communication Composer Modal */}
      {showModal &&
        createPortal(
          <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1100, padding: "1rem" }}>
            <div className="card" style={{ width: "560px", maxWidth: "100%", maxHeight: "90vh", overflowY: "auto", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ margin: 0 }}>{editingItem ? "Edit Communication" : "New Communication"}</h2>
                <button className="icon-btn" type="button" onClick={() => setShowModal(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div className="input-group">
                    <label className="input-label">Category</label>
                    <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="announcement">Announcement</option>
                      <option value="notice">Notice</option>
                      <option value="update">Update</option>
                      <option value="event">Event</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Priority</label>
                    <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div className="input-group">
                    <label className="input-label">Audience</label>
                    <select
                      className="input-field"
                      value={form.visibility}
                      onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                    >
                      <option value="public">Public (All Employees)</option>
                      <option value="personal">Personal (Direct Message)</option>
                    </select>
                  </div>
                  {form.visibility === "personal" && (
                    <div className="input-group">
                      <label className="input-label">Recipient Employee *</label>
                      <select
                        required
                        className="input-field"
                        value={form.recipient_id}
                        onChange={(e) => setForm({ ...form, recipient_id: e.target.value })}
                      >
                        <option value="">Select employee...</option>
                        {employees.map((emp) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.name} ({emp.employee_id})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="input-group">
                  <label className="input-label">Title *</label>
                  <input
                    required
                    className="input-field"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Warehouse notice or event title"
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Message Body *</label>
                  <textarea
                    required
                    rows={4}
                    maxLength={2000}
                    className="input-field"
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    placeholder="Enter message details..."
                  />
                </div>

                {form.category === "event" && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    <div className="input-group">
                      <label className="input-label">Event Start (Local Time)</label>
                      <input
                        type="datetime-local"
                        className="input-field"
                        value={form.event_start_local}
                        onChange={(e) => setForm({ ...form, event_start_local: e.target.value })}
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Event End (Local Time)</label>
                      <input
                        type="datetime-local"
                        className="input-field"
                        value={form.event_end_local}
                        onChange={(e) => setForm({ ...form, event_end_local: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div className="input-group">
                    <label className="input-label">Delivery Mode</label>
                    <select
                      className="input-field"
                      value={form.publish_mode}
                      onChange={(e) => setForm({ ...form, publish_mode: e.target.value })}
                    >
                      <option value="now">Publish Now</option>
                      <option value="schedule">Schedule for Later</option>
                      <option value="draft">Save as Draft</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Optional Expiry (Local)</label>
                    <input
                      type="datetime-local"
                      className="input-field"
                      value={form.expires_at_local}
                      onChange={(e) => setForm({ ...form, expires_at_local: e.target.value })}
                    />
                  </div>
                </div>

                {form.publish_mode === "schedule" && (
                  <div className="input-group">
                    <label className="input-label">Schedule Publish Date & Time (Local Time) *</label>
                    <input
                      required
                      type="datetime-local"
                      className="input-field"
                      value={form.publish_at_local}
                      onChange={(e) => setForm({ ...form, publish_at_local: e.target.value })}
                    />
                  </div>
                )}

                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                  <input type="checkbox" checked={form.is_pinned} onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })} />
                  Pin to top
                </label>

                {form.visibility === "public" && (
                  <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                    <input type="checkbox" checked={form.send_push} onChange={(e) => setForm({ ...form, send_push: e.target.checked })} />
                    Send push notification when published
                  </label>
                )}

                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={createMut.isPending || updateMut.isPending}>
                    {editingItem
                      ? "Save Changes"
                      : form.publish_mode === "schedule"
                        ? "Schedule Communication"
                        : form.publish_mode === "draft"
                          ? "Save Draft"
                          : "Publish Now"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Request Detail & Respond Modal */}
      {activeRequestId &&
        createPortal(
          <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1100, padding: "1rem" }}>
            <div className="card" style={{ width: "540px", maxWidth: "100%", maxHeight: "90vh", overflowY: "auto", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ margin: 0 }}>Employee Request</h2>
                <button className="icon-btn" type="button" onClick={() => setActiveRequestId(null)}>
                  <X size={18} />
                </button>
              </div>

              {reqDetailLoading || !activeRequest ? (
                <div style={{ padding: "2rem", textAlign: "center" }}>
                  <Loader2 size={24} className="spin" />
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  <div>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-text-secondary)" }}>
                      {activeRequest.request_code} · {REQUEST_TYPE_LABELS[activeRequest.request_type] || activeRequest.request_type}
                    </div>
                    <h3 style={{ margin: "0.2rem 0" }}>{activeRequest.subject}</h3>
                    <div style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                      From {activeRequest.sender_id?.name} ({activeRequest.sender_id?.employee_id}) · {formatDate(activeRequest.createdAt)}
                    </div>
                    {activeRequest.attendance_date && (
                      <div style={{ fontSize: "0.8rem", marginTop: "0.2rem" }}>
                        Attendance Date: <strong>{activeRequest.attendance_date}</strong>
                      </div>
                    )}
                    <p style={{ margin: "0.65rem 0 0", padding: "0.75rem", backgroundColor: "var(--color-bg)", borderRadius: "8px", fontSize: "0.875rem" }}>
                      {activeRequest.message}
                    </p>
                  </div>

                  {Array.isArray(activeRequest.responses) && activeRequest.responses.length > 0 && (
                    <div>
                      <strong style={{ fontSize: "0.85rem" }}>Response History</strong>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.4rem" }}>
                        {activeRequest.responses.map((r, idx) => (
                          <div key={idx} style={{ padding: "0.6rem 0.75rem", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "0.82rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                              <span>{r.responder_name}</span>
                              <span style={{ color: "var(--color-text-secondary)", fontWeight: 400 }}>{formatDate(r.created_at)}</span>
                            </div>
                            <p style={{ margin: "0.25rem 0 0" }}>{r.message}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <hr style={{ border: "none", borderTop: "1px solid var(--color-border)", margin: "0.25rem 0" }} />

                  <div className="input-group">
                    <label className="input-label">Update Status</label>
                    <select className="input-field" value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
                      <option value="new">New</option>
                      <option value="in_review">In Review</option>
                      <option value="responded">Responded</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  {activeRequest.request_type === "password_reset" && (
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={approveResetPass}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setApproveResetPass(checked);
                          if (checked && (replyStatus === "new" || replyStatus === "responded")) {
                            setReplyStatus("resolved");
                          }
                        }}
                      />
                      Reset user&apos;s password to default (Pass@1234) and require change on login
                    </label>
                  )}

                  <div className="input-group">
                    <label className="input-label">Admin Response</label>
                    <textarea
                      rows={3}
                      className="input-field"
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      placeholder="Write a clear response for the employee (never enter passwords or secrets)..."
                    />
                  </div>

                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setActiveRequestId(null)}>
                      Close
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={respondMut.isPending}
                      onClick={() =>
                        respondMut.mutate({
                          id: activeRequest._id,
                          data: {
                            message: replyMessage,
                            status: replyStatus,
                            approve_password_reset: approveResetPass,
                          },
                        })
                      }
                    >
                      {respondMut.isPending ? "Saving..." : "Send Response & Update"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AnnouncementsPage;
