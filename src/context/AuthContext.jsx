import React, { createContext, useState, useEffect } from "react";
import api from "../api/axios";
import { startWorkHoursKeepAlive } from "../utils/keepAlive";

export const AuthContext = createContext(null);

const ALLOWED_ADMIN_ROLES = ["developer", "admin", "acting_admin"];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stopKeepAlive = startWorkHoursKeepAlive();
    const initAuth = async () => {
      const token = localStorage.getItem("wms_admin_token");
      if (token) {
        try {
          const res = await api.get("/auth/me");
          const fetchedUser = res.data?.user || res.data;
          if (res.success && ALLOWED_ADMIN_ROLES.includes(fetchedUser?.role)) {
            setUser(fetchedUser);
          } else {
            localStorage.removeItem("wms_admin_token");
          }
        } catch (error) {
          console.error("Auth check failed:", error);
          localStorage.removeItem("wms_admin_token");
        }
      }
      setLoading(false);
    };

    initAuth();
    return () => stopKeepAlive();
  }, []);

  const login = async (employeeId, password) => {
    const res = await api.post("/auth/login", {
      employee_id: employeeId,
      password,
      platform: "Web",
    });
    if (res.success) {
      if (!ALLOWED_ADMIN_ROLES.includes(res.data.user.role)) {
        throw new Error("Access denied: Admin role required");
      }
      localStorage.setItem("wms_admin_token", res.data.token);
      setUser(res.data.user);
      return res.data;
    }
    throw new Error(res.message);
  };

  const logout = () => {
    api.post("/auth/logout").catch(() => {});
    localStorage.removeItem("wms_admin_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
