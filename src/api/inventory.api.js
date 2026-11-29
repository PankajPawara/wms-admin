import api from "./axios";

export const getInventory = async ({
  page = 1,
  limit = 25,
  search = "",
  searchBy = "all",
  sortBy = "location",
  sortOrder = "asc",
}) => {
  const params = { page, limit, searchBy, sortBy, sortOrder };
  if (search) params.search = search;
  return await api.get("/inventory", { params });
};

export const getInventoryVersion = async () => {
  return await api.get("/inventory/version");
};

export const getUploadHistory = async (limit = 15) => {
  return await api.get("/inventory/imports", { params: { limit } });
};

export const validateInventoryUpload = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return await api.post("/inventory/import/validate", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 90000,
  });
};

export const confirmInventoryUpload = async ({ import_id, mode = "smart" }) => {
  return await api.post("/inventory/import/confirm", { import_id, mode }, { timeout: 120000 });
};

export const importInventory = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return await api.post("/inventory/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
  });
};

export const updateInventoryItem = async ({ id, data }) => {
  return await api.patch(`/inventory/${id}`, data);
};

export const deleteInventoryItem = async (id) => {
  return await api.delete(`/inventory/${id}`);
};
