import {
  Megaphone,
  FileText,
  RefreshCw,
  Calendar,
  Inbox,
  ArrowDown,
  Minus,
  AlertTriangle,
  AlertOctagon,
} from "lucide-react";

export const CATEGORY_CONFIG = {
  announcement: {
    label: "Announcement",
    icon: Megaphone,
    bg: "#f3e8ff",
    fg: "#7c3aed",
    border: "#ddd6fe",
  },
  notice: {
    label: "Notice",
    icon: FileText,
    bg: "#dbeafe",
    fg: "#2563eb",
    border: "#bfdbfe",
  },
  update: {
    label: "Update",
    icon: RefreshCw,
    bg: "#ccfbf1",
    fg: "#0d9488",
    border: "#99f6e4",
  },
  event: {
    label: "Event",
    icon: Calendar,
    bg: "#ffedd5",
    fg: "#d97706",
    border: "#fed7aa",
  },
  request: {
    label: "Request",
    icon: Inbox,
    bg: "#ffe4e6",
    fg: "#e11d48",
    border: "#fecdd3",
  },
};

export const PRIORITY_CONFIG = {
  low: { label: "Low", icon: ArrowDown, bg: "#f1f5f9", fg: "#475569" },
  normal: { label: "Normal", icon: Minus, bg: "#e2e8f0", fg: "#334155" },
  high: { label: "High", icon: AlertTriangle, bg: "#fef3c7", fg: "#b45309" },
  urgent: { label: "Urgent", icon: AlertOctagon, bg: "#fee2e2", fg: "#b91c1c" },
};

export const REQUEST_TYPE_LABELS = {
  password_reset: "Password Reset",
  leave: "Leave",
  half_day: "Half Day",
  attendance_query: "Attendance Discrepancy",
  payout_query: "Payout Discrepancy",
  general: "General Request",
};

export const REQUEST_STATUS_CONFIG = {
  new: { label: "New", bg: "#dbeafe", fg: "#1d4ed8" },
  in_review: { label: "In Review", bg: "#fef3c7", fg: "#b45309" },
  responded: { label: "Responded", bg: "#f3e8ff", fg: "#7c3aed" },
  resolved: { label: "Resolved", bg: "#dcfce7", fg: "#15803d" },
  closed: { label: "Closed", bg: "#e2e8f0", fg: "#475569" },
};

export const getCategoryMeta = (raw) => {
  const key = String(raw || "announcement").toLowerCase();
  if (key === "location") return CATEGORY_CONFIG.update;
  return CATEGORY_CONFIG[key] || CATEGORY_CONFIG.announcement;
};

export const getPriorityMeta = (raw) => {
  const key = String(raw || "normal").toLowerCase();
  if (key === "important") return PRIORITY_CONFIG.high;
  return PRIORITY_CONFIG[key] || PRIORITY_CONFIG.normal;
};
