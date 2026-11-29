import api, { getLastApiActivityAt } from "../api/axios";

const PING_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const IDLE_SKIP_MS = 8 * 60 * 1000;

/** Checks if current local warehouse time (IST +05:30) falls in Mon-Sat 08:30 - 21:30. */
export const isWithinWorkHours = (now = new Date()) => {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const day = ist.getUTCDay(); // 0=Sun, 1..6=Mon..Sat
  if (day === 0) return false;
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return mins >= 8 * 60 + 30 && mins <= 21 * 60 + 30;
};

export const preWarmBackend = async () => {
  try {
    await api.get("/system/health", { timeout: 55000 });
  } catch (_) {
    // Silent wake-up best effort
  }
};

export const startWorkHoursKeepAlive = () => {
  preWarmBackend();
  const timer = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (!navigator.onLine) return;
    if (!isWithinWorkHours()) return;
    if (Date.now() - getLastApiActivityAt() < IDLE_SKIP_MS) return;
    preWarmBackend();
  }, PING_INTERVAL_MS);

  return () => clearInterval(timer);
};
