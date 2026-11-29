import React from "react";
import { Loader2 } from "lucide-react";

const PageLoadingScreen = ({ fullScreen = false, message = "Loading view..." }) => {
  if (fullScreen) {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          width: "100vw",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          backgroundColor: "var(--color-bg)",
          color: "var(--color-text-primary)",
        }}
      >
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "14px",
            backgroundColor: "var(--color-primary-light)",
            color: "var(--color-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <Loader2 size={26} className="spin" />
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: "1rem" }}>TULSI SPARE</div>
          <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)", marginTop: "0.2rem" }}>
            {message}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" role="status" aria-live="polite" aria-label={message}>
      <div className="route-progress-track">
        <div className="route-progress-bar" />
      </div>

      <div
        className="card"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.9rem",
          padding: "1rem 1.25rem",
          marginBottom: "1.25rem",
        }}
      >
        <div
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "10px",
            backgroundColor: "var(--color-primary-light)",
            color: "var(--color-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Loader2 size={20} className="spin" />
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: "0.95rem", color: "var(--color-text-primary)" }}>
            {message}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--color-text-secondary)" }}>
            Preparing dashboard module &amp; latest data
          </div>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: "1.25rem" }}>
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="card" style={{ padding: "1.25rem" }}>
            <div className="skeleton-block" style={{ width: "45%", height: "14px", marginBottom: "0.75rem" }} />
            <div className="skeleton-block" style={{ width: "65%", height: "28px" }} />
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
        <div className="skeleton-block" style={{ width: "30%", height: "18px" }} />
        <div className="skeleton-block" style={{ width: "100%", height: "44px" }} />
        <div className="skeleton-block" style={{ width: "100%", height: "44px" }} />
        <div className="skeleton-block" style={{ width: "85%", height: "44px" }} />
      </div>
    </div>
  );
};

export default PageLoadingScreen;
