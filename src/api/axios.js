import axios from "axios";

let lastApiActivityAt = 0;

export const getLastApiActivityAt = () => lastApiActivityAt;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://wms-backend-sb54.onrender.com/api",
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
    "X-Client-Platform": "Web",
  },
});

api.interceptors.request.use(
  (config) => {
    lastApiActivityAt = Date.now();
    const token = localStorage.getItem("wms_admin_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    lastApiActivityAt = Date.now();
    return response.data;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("wms_admin_token");
    }
    return Promise.reject(error.response?.data || error);
  }
);

export default api;
