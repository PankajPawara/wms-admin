import React, { useState, useEffect } from "react";
import { Bell, Search, User, X, Check, ExternalLink, Inbox, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import {
  getUnifiedCommunications,
  markCommunicationRead,
  deleteCommunicationItem,
  markAllCommunicationsRead,
} from "../../api/communications.api";
import { formatTimeAgo } from "../../utils/format";
import { getCategoryMeta } from "../../utils/communicationStyles";

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showNotif, setShowNotif] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null);

  const { data: feedRes, refetch } = useQuery({
    queryKey: ["adminBadgeSummary"],
    queryFn: () => getUnifiedCommunications({ limit: 15 }),
    refetchInterval: 20000,
  });

  const items = feedRes?.data?.items || [];
  const unreadCount = feedRes?.data?.unread_count ?? items.filter((x) => !x.is_read).length;
  const pendingRequestsCount = feedRes?.data?.pending_requests_count ?? 0;

  useEffect(() => {
    if (showNotif) {
      refetch();
    }
  }, [showNotif, refetch]);

  const showTempFeedback = (text, isError = false) => {
    setActionFeedback({ text, isError });
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const invalidateBadges = () => {
    queryClient.invalidateQueries({ queryKey: ["adminBadgeSummary"] });
    queryClient.invalidateQueries({ queryKey: ["adminRequests"] });
    queryClient.invalidateQueries({ queryKey: ["adminRequestDetail"] });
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
      invalidateBadges();
    } catch (err) {
      showTempFeedback(
        err?.response?.data?.message || "Failed to update request.",
        true
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenItem = async (item) => {
    if (!item.is_read && item.source && item.id) {
      markCommunicationRead(item.source, item.id)
        .then(invalidateBadges)
        .catch(() => {});
    }
    setShowNotif(false);
    if (item.source === "request") {
      navigate(`/announcements?tab=requests&requestId=${encodeURIComponent(item.id)}`);
    } else {
      navigate("/announcements");
    }
  };

  const handleDeleteItem = async (e, item) => {
    e.stopPropagation();
    setActionBusyId(item.id);
    try {
      await deleteCommunicationItem(item.source || "notification", item.id);
      invalidateBadges();
    } catch (err) {
      showTempFeedback(err?.response?.data?.message || "Failed to delete notification.", true);
    } finally {
      setActionBusyId(null);
    }
  };

  const clearNotifs = async () => {
    try {
      await markAllCommunicationsRead();
      invalidateBadges();
    } catch {
      // ignore transient error
    }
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
        {pendingRequestsCount > 0 && (
          <button
            type="button"
            className="pending-requests-pill"
            onClick={() => navigate("/announcements?tab=requests")}
            title="View pending employee requests"
          >
            <Inbox size={14} />
            <span>
              {pendingRequestsCount} Pending{" "}
              {pendingRequestsCount === 1 ? "Request" : "Requests"}
            </span>
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={() => setShowNotif((v) => !v)}
          style={{ position: "relative" }}
          aria-label={
            unreadCount > 0
              ? `Open notifications (${unreadCount} unread)`
              : "Open notifications"
          }
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="badge-count">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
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
            width: "400px",
            maxHeight: "520px",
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
                type="button"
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
                type="button"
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
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {items.slice(0, 15).map((n) => {
                const isLegacyResetReq =
                  n.source === "notification" && n.raw_category === "PASSWORD_RESET_REQUEST";
                const canActionReset = isLegacyResetReq && !n.is_actioned;
                const catMeta = getCategoryMeta(n.category);
                return (
                  <div
                    key={`${n.source}-${n.id}`}
                    onClick={() => {
                      if (!canActionReset) handleOpenItem(n);
                    }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.35rem",
                      borderBottom: "1px solid var(--color-divider)",
                      padding: "0.55rem",
                      borderRadius: "8px",
                      backgroundColor: n.is_read
                        ? "transparent"
                        : "rgba(124, 58, 237, 0.06)",
                      cursor: canActionReset ? "default" : "pointer",
                      opacity: n.is_read ? 0.85 : 1,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "0.5rem",
                        alignItems: "center",
                      }}
                    >
                      <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                        {!n.is_read && (
                          <span
                            style={{
                              width: "7px",
                              height: "7px",
                              borderRadius: "50%",
                              backgroundColor: "#ef4444",
                            }}
                          />
                        )}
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
                        {!n.is_read && (
                          <span
                            style={{
                              fontSize: "0.65rem",
                              fontWeight: 700,
                              color: "var(--color-primary)",
                            }}
                          >
                            NEW
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                        <span
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--color-text-secondary)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatTimeAgo(n.published_at)}
                        </span>
                        <button
                          type="button"
                          title="Delete notification"
                          aria-label="Delete notification"
                          disabled={actionBusyId === n.id}
                          onClick={(e) => handleDeleteItem(e, n)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--color-text-secondary)",
                            cursor: "pointer",
                            padding: "2px",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <strong style={{ fontSize: "0.875rem" }}>{n.title}</strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
                      {String(n.body || "").slice(0, 140)}
                    </span>
                    {n.source === "request" && (
                      <span
                        style={{
                          fontSize: "0.72rem",
                          color: "var(--color-primary)",
                          fontWeight: 600,
                        }}
                      >
                        Click to open & resolve request
                      </span>
                    )}
                    {canActionReset && (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: "0.5rem",
                          marginTop: "0.25rem",
                        }}
                      >
                        <button
                          type="button"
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
                          type="button"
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
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-text-secondary)",
                          fontWeight: 600,
                        }}
                      >
                        Resolved ({n.metadata?.decision === "rejected" ? "Rejected" : "Approved"})
                      </span>
                    )}
                  </div>
                );
              })}
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.4rem" }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setShowNotif(false);
                    navigate("/announcements?tab=requests");
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: "#ffe4e6",
                    color: "#be123c",
                    fontSize: "0.82rem",
                    padding: "0.5rem",
                  }}
                >
                  <Inbox size={14} style={{ marginRight: "0.25rem" }} />
                  Requests{pendingRequestsCount > 0 ? ` (${pendingRequestsCount})` : ""}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={clearNotifs}
                  style={{
                    flex: 1,
                    backgroundColor: "var(--color-primary-light)",
                    color: "var(--color-primary)",
                    fontSize: "0.82rem",
                    padding: "0.5rem",
                  }}
                >
                  <Check size={14} style={{ marginRight: "0.25rem" }} /> Mark all read
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
