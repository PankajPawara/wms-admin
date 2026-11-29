import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Megaphone,
  Plus,
  Pin,
  Archive,
  Send,
  Edit2,
  X,
  Loader2,
} from "lucide-react";
import {
  getAdminAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  archiveAnnouncement,
  resendAnnouncementPush,
} from "../api/announcements.api";
import { formatTimeAgo } from "../utils/format";
import { useToast } from "../hooks/useToast";
import "../styles/pages.css";

const AnnouncementsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    title: "",
    body: "",
    category: "announcement",
    priority: "normal",
    is_pinned: false,
    publish_now: true,
    send_push: true,
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["adminAnnouncements", statusFilter],
    queryFn: () => getAdminAnnouncements({ status: statusFilter }),
  });

  const items = res?.data?.items || [];

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["adminAnnouncements"] });

  const createMut = useMutation({
    mutationFn: createAnnouncement,
    onSuccess: () => {
      toast.success("Announcement saved");
      setShowModal(false);
      invalidate();
    },
    onError: (e) => toast.error(e.message || "Failed to save announcement"),
  });

  const updateMut = useMutation({
    mutationFn: updateAnnouncement,
    onSuccess: () => {
      toast.success("Announcement updated (push not resent automatically)");
      setShowModal(false);
      setEditingItem(null);
      invalidate();
    },
    onError: (e) => toast.error(e.message || "Update failed"),
  });

  const publishMut = useMutation({
    mutationFn: publishAnnouncement,
    onSuccess: () => {
      toast.success("Announcement published");
      invalidate();
    },
  });

  const archiveMut = useMutation({
    mutationFn: archiveAnnouncement,
    onSuccess: () => {
      toast.success("Announcement archived");
      invalidate();
    },
  });

  const pushMut = useMutation({
    mutationFn: resendAnnouncementPush,
    onSuccess: () => toast.success("Push notification sent to employees"),
    onError: (e) => toast.error(e.message || "Push send failed"),
  });

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      title: "",
      body: "",
      category: "announcement",
      priority: "normal",
      is_pinned: false,
      publish_now: true,
      send_push: true,
    });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      body: item.body,
      category: item.category || "announcement",
      priority: item.priority || "normal",
      is_pinned: Boolean(item.is_pinned),
      publish_now: item.status === "published",
      send_push: false,
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingItem) {
      updateMut.mutate({
        id: editingItem._id,
        data: {
          title: form.title,
          body: form.body,
          category: form.category,
          priority: form.priority,
          is_pinned: form.is_pinned,
        },
      });
    } else {
      createMut.mutate(form);
    }
  };

  return (
    <div className="page-container page-enter">
      <div className="dashboard-header">
        <div>
          <h1>Announcements</h1>
          <p style={{ margin: "0.25rem 0 0", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
            Publish notices, events, app updates, and location announcements to employees
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} />
          Create Announcement
        </button>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
          {[
            { label: "All", value: "" },
            { label: "Published", value: "published" },
            { label: "Drafts", value: "draft" },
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

        {isLoading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <Loader2 size={24} className="spin" />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--color-text-secondary)" }}>
            No announcements found.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {items.map((item) => (
              <div
                key={item._id}
                style={{
                  padding: "1rem",
                  borderRadius: "10px",
                  border: "1px solid var(--color-border)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "1rem",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ flex: 1, minWidth: "240px" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap", marginBottom: "0.35rem" }}>
                    <Megaphone size={16} color="var(--color-primary)" />
                    <strong style={{ fontSize: "1rem" }}>{item.title}</strong>
                    {item.is_pinned && <span className="badge badge-info"><Pin size={12} /> Pinned</span>}
                    <span className={`badge ${item.status === "published" ? "badge-success" : item.status === "archived" ? "badge-danger" : "badge-warning"}`}>
                      {item.status}
                    </span>
                    <span className="badge">{item.category}</span>
                    <span className="badge">{item.priority}</span>
                  </div>
                  <p style={{ margin: "0.25rem 0 0.5rem", fontSize: "0.875rem", color: "var(--color-text-secondary)" }}>
                    {item.body}
                  </p>
                  <div style={{ fontSize: "0.75rem", color: "var(--color-text-secondary)" }}>
                    By {item.created_by?.name || "Admin"} · {formatTimeAgo(item.createdAt)}
                    {item.push_sent_at ? ` · Push sent ${formatTimeAgo(item.push_sent_at)}` : ""}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <button className="btn btn-secondary" onClick={() => openEdit(item)} title="Edit Notice">
                    <Edit2 size={14} /> Edit
                  </button>
                  {item.status === "draft" && (
                    <button
                      className="btn btn-primary"
                      onClick={() => publishMut.mutate({ id: item._id, send_push: true })}
                    >
                      Publish
                    </button>
                  )}
                  {item.status === "published" && (
                    <button
                      className="btn btn-secondary"
                      disabled={pushMut.isPending}
                      onClick={() => pushMut.mutate(item._id)}
                      title="Explicitly resend push notification"
                    >
                      <Send size={14} /> Send Push
                    </button>
                  )}
                  {item.status !== "archived" && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => archiveMut.mutate(item._id)}
                      title="Archive Notice"
                    >
                      <Archive size={14} /> Archive
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal &&
        createPortal(
          <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1100, padding: "1rem" }}>
            <div className="card" style={{ width: "500px", maxWidth: "100%", padding: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h2 style={{ margin: 0 }}>{editingItem ? "Edit Announcement" : "Create Announcement"}</h2>
                <button className="icon-btn" type="button" onClick={() => setShowModal(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                <div className="input-group">
                  <label className="input-label">Title</label>
                  <input
                    required
                    className="input-field"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Monthly Warehouse Meeting"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div className="input-group">
                    <label className="input-label">Type</label>
                    <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="announcement">Announcement</option>
                      <option value="event">Event</option>
                      <option value="update">Update</option>
                      <option value="location">Location</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Priority</label>
                    <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <option value="normal">Normal</option>
                      <option value="important">Important</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Message</label>
                  <textarea
                    required
                    rows={4}
                    maxLength={2000}
                    className="input-field"
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    placeholder="Enter notice message..."
                  />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                  <input type="checkbox" checked={form.is_pinned} onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })} />
                  Pin to top
                </label>
                {!editingItem && (
                  <>
                    <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                      <input type="checkbox" checked={form.publish_now} onChange={(e) => setForm({ ...form, publish_now: e.target.checked })} />
                      Publish immediately (uncheck to save as draft)
                    </label>
                    {form.publish_now && (
                      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                        <input type="checkbox" checked={form.send_push} onChange={(e) => setForm({ ...form, send_push: e.target.checked })} />
                        Send Firebase push notification now
                      </label>
                    )}
                  </>
                )}
                <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={createMut.isPending || updateMut.isPending}>
                    {editingItem ? "Save Changes" : form.publish_now ? "Publish Announcement" : "Save Draft"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AnnouncementsPage;
