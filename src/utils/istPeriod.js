import { useEffect, useState } from "react";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Returns the current warehouse calendar day string (`YYYY-MM-DD`) in IST (+05:30). */
export const getIstDayKey = (now = new Date()) => {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const day = String(ist.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** React hook that updates immediately when the IST day rolls over (midnight +05:30). */
export const useIstDayKey = (pollMs = 30000) => {
  const [dayKey, setDayKey] = useState(() => getIstDayKey());

  useEffect(() => {
    const syncDayKey = () => {
      const next = getIstDayKey();
      setDayKey((prev) => (prev === next ? prev : next));
    };
    const timer = setInterval(syncDayKey, pollMs);
    window.addEventListener("focus", syncDayKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", syncDayKey);
    };
  }, [pollMs]);

  return dayKey;
};
