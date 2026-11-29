import { describe, it, expect } from "vitest";
import { isWithinWorkHours } from "./keepAlive";

describe("Admin Work-Hours Keep-Alive Window (08:30 - 21:30 IST, Mon-Sat)", () => {
  it("returns true during weekday warehouse hours", () => {
    // 2026-11-28 is Saturday; 04:30 UTC == 10:00 IST
    expect(isWithinWorkHours(new Date("2026-11-28T04:30:00.000Z"))).toBe(true);
    // 15:45 UTC == 21:15 IST
    expect(isWithinWorkHours(new Date("2026-11-28T15:45:00.000Z"))).toBe(true);
  });

  it("returns false outside work hours or on Sunday", () => {
    // 2026-11-28 02:30 UTC == 08:00 IST (before 08:30)
    expect(isWithinWorkHours(new Date("2026-11-28T02:30:00.000Z"))).toBe(false);
    // 2026-11-28 16:30 UTC == 22:00 IST (after 21:30)
    expect(isWithinWorkHours(new Date("2026-11-28T16:30:00.000Z"))).toBe(false);
    // 2026-11-29 is Sunday 12:00 IST
    expect(isWithinWorkHours(new Date("2026-11-29T06:30:00.000Z"))).toBe(false);
  });
});
