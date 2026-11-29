import React, { useState, useEffect, useCallback } from "react";
import { Bell, Search, User, X, Check, ExternalLink } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { formatTimeAgo } from "../../utils/format";
import { getCategoryMeta } from "../../utils/communicationStyles";

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  const fetchNotifications = useCallback(() => {
    api
      .get("/communications", { params: { limit: 15 } })
      .then((res) => {
        const list = res.data?.data?.items || [];
        const totalUnread = res.data?.data?.unread_count ?? list.filter((x) => !x.is_read).length;
        setItems(list);
        setUnreadCount(totalUnread);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchNotifications();
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);

  useEffect(() => {
    if (showNotif) {
      fetchNotifications();
    }
  }, [showNotif, fetchNotifications]);

  const showTempFeedback = (text, isError = false) => {
    setActionFeedback({ text, isError });
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const handleResetDecision = async (notifId, action) => {
    setActionBusyId(notifId);
    try {
      await api.patch(`/notifications/${notifId}/action`, { action });
      showTempFeedback(
        action === "approve"
          ? "Password reset approved (default password set). User notified."
          : "Password reset request rejected."
      );
      fetchNotifications();
    } catch (err) {
      showTempFeedback(
        err?.response?.data?.message || "Failed to update request.",
        true
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const clearNotifs = async () => {
    try {
      await api.post("/communications/read-all");
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (_) {}
  };

  return (
    <header className="top-header">
      <div className="header-search">
        <Search size={20} className="search-icon" />
        <input
          type="text"
          placeholder="Search inventory, employees, communications..."
          aria-label="Search inventory, employees, communications"
        />
      </div>

      <div className="header-actions">
        <button
          className="icon-btn"
          onClick={() => setShowNotif((v) => !v)}
          style={{ position: "relative" }}
          aria-label="Open notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && <span className="badge-dot"></span>}
        </button>

        <div
          className="user-profile"
          onClick={() => navigate("/settings")}
          style={{ cursor: "pointer" }}
        >
          <div className="avatar">
            <User size={20} />
          </div>
          <div className="user-info">
            <span className="user-name">{user?.name || "Admin"}</span>
            <span className="user-role">{user?.role || "Administrator"}</span>
          </div>
        </div>
      </div>

      {showNotif && (
        <div
          style={{
            position: "absolute",
            top: "70px",
            right: "120px",
            width: "380px",
            maxHeight: "500px",
            overflowY: "auto",
            backgroundColor: "var(--color-surface)",
            boxShadow: "var(--shadow-md)",
            borderRadius: "var(--radius-md)",
            zIndex: 1000,
            padding: "1rem",
            border: "1px solid var(--color-border)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.75rem",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "1rem" }}>
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </h3>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <button
                className="icon-btn"
                title="Open Communication Center"
                onClick={() => {
                  setShowNotif(false);
                  navigate("/announcements");
                }}
              >
                <ExternalLink size={15} />
              </button>
              <button
                className="icon-btn"
                onClick={() => setShowNotif(false)}
                style={{ padding: 0 }}
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {actionFeedback && (
            <div
              style={{
                padding: "0.5rem 0.75rem",
                marginBottom: "0.75rem",
                borderRadius: "var(--radius-sm)",
                fontSize: "0.8rem",
                backgroundColor: actionFeedback.isError ? "#fee2e2" : "#dcfce7",
                color: actionFeedback.isError ? "#991b1b" : "#166534",
              }}
            >
              {actionFeedback.text}
            </div>
          )}

          {items.length === 0 ? (
            <div
              style={{
                color: "var(--color-text-secondary)",
                textAlign: "center",
                padding: "1rem 0",
              }}
            >
              No communications or requests yet
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {items.slice(0, 15).map((n) => {
                const isLegacyResetReq = n.source === "notification" && n.raw_category === "PASSWORD_RESET_REQUEST";
                const canActionReset = isLegacyResetReq && !n.is_actioned;
                const catMeta = getCategoryMeta(n.category);
                return (
                  <div
                    key={`${n.source}-${n.id}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.35rem",
                      borderBottom: "1px solid var(--color-divider)",
                      paddingBottom: "0.65rem",
                      opacity: n.is_read ? 0.85 : 1,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "999px",
                          backgroundColor: catMeta.bg,
                          color: catMeta.fg,
                        }}
                      >
                        {catMeta.label}
                      </span>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-text-secondary)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatTimeAgo(n.published_at)}
                      </span>
                    </div>
                    <strong style={{ fontSize: "0.875rem" }}>{n.title}</strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                      {String(n.body || "").slice(0, 140)}
                    </span>
                    {canActionReset && (
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.25rem" }}>
                        <button
                          className="btn"
                          disabled={actionBusyId === n.id}
                          onClick={() => handleResetDecision(n.id, "reject")}
                          style={{
                            padding: "0.3rem 0.65rem",
                            fontSize: "0.75rem",
                            backgroundColor: "#fee2e2",
                            color: "#b91c1c",
                          }}
                        >
                          Reject
                        </button>
                        <button
                          className="btn"
                          disabled={actionBusyId === n.id}
                          onClick={() => handleResetDecision(n.id, "approve")}
                          style={{
                            padding: "0.3rem 0.65rem",
                            fontSize: "0.75rem",
                            backgroundColor: "#16a34a",
                            color: "#ffffff",
                          }}
                        >
                          Approve
                        </button>
                      </div>
                    )}
                    {isLegacyResetReq && n.is_actioned && (
                      <span style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)", fontWeight: 600 }}>
                        Resolved ({n.metadata?.decision === "rejected" ? "Rejected" : "Approved"})
                      </span>
                    )}
                  </div>
                );
              })}
              <button
                className="btn"
                onClick={clearNotifs}
                style={{
                  marginTop: "0.5rem",
                  backgroundColor: "var(--color-primary-light)",
                  color: "var(--color-primary)",
                  fontSize: "0.875rem",
                  padding: "0.5rem",
                }}
              >
                <Check size={14} style={{ marginRight: "0.25rem" }} /> Mark all as read
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
