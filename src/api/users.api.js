import api from "./axios";

export const getUsers = async (params = {}) => {
  return await api.get("/users", { params });
};

export const getUserPresence = async () => {
  return await api.get("/users/presence");
};

export const createUser = async (userData) => {
  return await api.post("/users", userData);
};

export const updateUserStatus = async (id, status) => {
  return await api.patch(`/users/${id}/status`, { status });
};

export const updateUser = async (id, userData) => {
  return await api.put(`/users/${id}`, userData);
};

export const resetUserPassword = async (id) => {
  return await api.post(`/users/${id}/reset-password`);
};

export const deleteUser = async (id) => {
  return await api.delete(`/users/${id}`);
};
