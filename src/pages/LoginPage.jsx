import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate, Navigate } from "react-router-dom";
import { Lock, User, ShieldCheck, X, KeyRound } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { preWarmBackend } from "../utils/keepAlive";
import "../styles/pages.css";

const LoginPage = () => {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [slowNote, setSlowNote] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    preWarmBackend();
  }, []);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSlowNote(false);
    setIsLoading(true);
    const slowTimer = setTimeout(() => setSlowNote(true), 3000);

    try {
      await login(employeeId, password);
      navigate("/");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      clearTimeout(slowTimer);
      setSlowNote(false);
      setIsLoading(false);
    }
  };

  return (
    <main className="login-container">
      <div className="login-background">
        <div className="logo-container">
          <div className="logo-icon-wrapper">
            <img
              src="/honda_logo.png"
              alt="TULSI SPARE Logo"
              style={{ width: "54px", height: "54px", objectFit: "contain" }}
            />
          </div>
          <h1>TULSI SPARE</h1>
          <div className="logo-tagline">
            <span className="logo-tagline-line" aria-hidden="true" />
            <span>Admin Portal</span>
            <span className="logo-tagline-line" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="login-card-wrapper display-hidden">
        <div className="card login-card">
          <h2>Admin Portal Login</h2>

          {error && <div className="error-message">{error}</div>}
          {slowNote && (
            <div
              style={{
                padding: "0.65rem 0.85rem",
                marginBottom: "1rem",
                borderRadius: "8px",
                backgroundColor: "var(--color-primary-light)",
                color: "var(--color-primary)",
                fontSize: "0.85rem",
              }}
            >
              Connecting to server (waking up)... Please wait a moment.
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="employeeId" className="input-label">Employee ID</label>
              <div className="input-with-icon">
                <User size={18} className="input-icon" aria-hidden="true" />
                <input
                  id="employeeId"
                  type="text"
                  className="input-field"
                  placeholder="Enter your ID"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="password" className="input-label">Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" aria-hidden="true" />
                <input
                  id="password"
                  type="password"
                  className="input-field"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="login-options">
              <label className="checkbox-label">
                <input type="checkbox" /> Remember Me
              </label>
              <button
                type="button"
                className="forgot-link"
                onClick={() => setShowForgotModal(true)}
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  color: "var(--color-primary)",
                  cursor: "pointer",
                  background: "none",
                  border: "none",
                }}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary login-btn"
              disabled={isLoading}
            >
              {isLoading ? "Authenticating..." : "LOGIN"}
            </button>
          </form>

          <div className="secure-badge">
            <ShieldCheck size={16} />
            <span>Secure & Trusted Access</span>
          </div>
        </div>
      </div>

      {showForgotModal &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowForgotModal(false);
            }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1001,
            }}
          >
            <div
              className="card page-enter"
              style={{
                width: "400px",
                padding: "2.5rem",
                textAlign: "center",
                position: "relative",
              }}
            >
              <button
                className="icon-btn"
                onClick={() => setShowForgotModal(false)}
                style={{ position: "absolute", top: "1rem", right: "1rem" }}
              >
                <X size={20} />
              </button>
              <div
                style={{
                  color: "var(--color-primary)",
                  marginBottom: "1.25rem",
                }}
              >
                <KeyRound size={48} style={{ margin: "0 auto" }} />
              </div>
              <h2
                style={{
                  fontSize: "1.25rem",
                  marginBottom: "0.75rem",
                  color: "var(--color-text-primary)",
                }}
              >
                Forgot Password?
              </h2>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  fontSize: "0.875rem",
                  lineHeight: "1.5",
                  marginBottom: "1.5rem",
                }}
              >
                For security reasons, database password resets are managed
                directly by WMS IT Support. Please contact your system
                administrator or the IT Help Desk to recover your account:
              </p>
              <div
                style={{
                  backgroundColor: "var(--color-bg)",
                  padding: "1rem",
                  borderRadius: "var(--radius-md)",
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  color: "var(--color-text-primary)",
                  marginBottom: "1.5rem",
                }}
              >
                support@wms.com
              </div>
              <button
                className="btn btn-primary"
                onClick={() => setShowForgotModal(false)}
                style={{ width: "100%" }}
              >
                Okay, I understand
              </button>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
};

export default LoginPage;
