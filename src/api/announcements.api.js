import api from "./axios";

export const getAdminAnnouncements = async (params = {}) => {
  return await api.get("/announcements/admin/all", { params });
};

export const createAnnouncement = async (data) => {
  return await api.post("/announcements", data);
};

export const updateAnnouncement = async ({ id, data }) => {
  return await api.patch(`/announcements/${id}`, data);
};

export const publishAnnouncement = async ({ id, send_push = false }) => {
  return await api.post(`/announcements/${id}/publish`, { send_push });
};

export const cancelAnnouncement = async (id) => {
  return await api.post(`/announcements/${id}/cancel`);
};

export const archiveAnnouncement = async (id) => {
  return await api.post(`/announcements/${id}/archive`);
};

export const resendAnnouncementPush = async (id) => {
  return await api.post(`/announcements/${id}/resend-push`);
};
