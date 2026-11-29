import { describe, it, expect } from "vitest";
import { getRouteLoader } from "./routeLoaders";

describe("routeLoaders", () => {
  it("resolves loader functions for all admin routes and falls back to dashboard", () => {
    expect(typeof getRouteLoader("/")).toBe("function");
    expect(typeof getRouteLoader("/inventory")).toBe("function");
    expect(typeof getRouteLoader("/employees")).toBe("function");
    expect(typeof getRouteLoader("/announcements")).toBe("function");
    expect(typeof getRouteLoader("/scan-activity")).toBe("function");
    expect(typeof getRouteLoader("/diagnostics")).toBe("function");
    expect(typeof getRouteLoader("/settings")).toBe("function");
    expect(getRouteLoader("/unknown")).toBe(getRouteLoader("/"));
  });
});
