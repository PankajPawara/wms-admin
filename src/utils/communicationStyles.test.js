import { describe, it, expect } from "vitest";
import {
  getCategoryMeta,
  getPriorityMeta,
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_CONFIG,
} from "./communicationStyles";

describe("communicationStyles", () => {
  it("maps all 5 categories and legacy location", () => {
    expect(getCategoryMeta("announcement").label).toBe("Announcement");
    expect(getCategoryMeta("notice").label).toBe("Notice");
    expect(getCategoryMeta("update").label).toBe("Update");
    expect(getCategoryMeta("event").label).toBe("Event");
    expect(getCategoryMeta("request").label).toBe("Request");
    expect(getCategoryMeta("location").label).toBe("Update");
    expect(getCategoryMeta("unknown").label).toBe("Announcement");
  });

  it("maps priorities and legacy important", () => {
    expect(getPriorityMeta("low").label).toBe("Low");
    expect(getPriorityMeta("normal").label).toBe("Normal");
    expect(getPriorityMeta("high").label).toBe("High");
    expect(getPriorityMeta("urgent").label).toBe("Urgent");
    expect(getPriorityMeta("important").label).toBe("High");
  });

  it("exposes attendance and payout discrepancy request labels and workflow statuses", () => {
    expect(REQUEST_TYPE_LABELS.attendance_query).toBe("Attendance Discrepancy");
    expect(REQUEST_TYPE_LABELS.payout_query).toBe("Payout Discrepancy");
    expect(Object.keys(REQUEST_STATUS_CONFIG)).toEqual([
      "new",
      "in_review",
      "responded",
      "resolved",
      "closed",
    ]);
  });
});
