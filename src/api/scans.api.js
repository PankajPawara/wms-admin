import api from "./axios";

export const getScanReport = async (params = {}) => {
  return await api.get("/scans/report", { params });
};

export const getScanExportUrl = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  const base = api.defaults.baseURL || "";
  return `${base}/scans/export${qs ? `?${qs}` : ""}`;
};
