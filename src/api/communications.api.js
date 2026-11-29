import api from "./axios";

export const getUnifiedCommunications = async (params = {}) => {
  return await api.get("/communications", { params });
};

export const markCommunicationRead = async (source, id) => {
  return await api.post(`/communications/${source}/${id}/read`);
};

export const deleteCommunicationItem = async (source, id) => {
  return await api.delete(`/communications/${source}/${id}`);
};

export const markAllCommunicationsRead = async () => {
  return await api.post("/communications/read-all");
};

export const getAdminRequests = async (params = {}) => {
  return await api.get("/requests", { params });
};

export const getRequestById = async (id) => {
  return await api.get(`/requests/${id}`);
};

export const respondToRequest = async ({ id, data }) => {
  return await api.post(`/requests/${id}/respond`, data);
};
