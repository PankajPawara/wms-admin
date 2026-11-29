import { describe, it, expect } from "vitest";
import { getIstDayKey } from "./istPeriod";

describe("getIstDayKey (IST Midnight Rollover)", () => {
  it("rolls over day at 00:00 IST (18:30 UTC)", () => {
    // 2026-11-29 18:29 UTC == 2026-11-29 23:59 IST
    expect(getIstDayKey(new Date("2026-11-29T18:29:00.000Z"))).toBe("2026-11-29");
    // 2026-11-29 18:30 UTC == 2026-11-30 00:00 IST
    expect(getIstDayKey(new Date("2026-11-29T18:30:00.000Z"))).toBe("2026-11-30");
  });
});
