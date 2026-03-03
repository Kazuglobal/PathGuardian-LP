import { describe, expect, it } from "vitest";

describe("route rewrites", () => {
  it("maps all required pages to mirrored html files", async () => {
    const mod = await import("../../next.config.mjs");
    const cfg = mod.default;
    const rewrites = await cfg.rewrites();
    const before = rewrites.beforeFiles as Array<{ source: string; destination: string }>;
    const bySource = new Map(before.map((item) => [item.source, item.destination]));

    expect(bySource.get("/")).toBe("/otoden/home.html");
    expect(bySource.get("/company")).toBe("/otoden/company.html");
    expect(bySource.get("/company/")).toBe("/otoden/company.html");
    expect(bySource.get("/work")).toBe("/otoden/work.html");
    expect(bySource.get("/work/")).toBe("/otoden/work.html");
    expect(bySource.get("/people")).toBe("/otoden/people.html");
    expect(bySource.get("/people/")).toBe("/otoden/people.html");
    expect(bySource.get("/contact")).toBe("/otoden/contact.html");
    expect(bySource.get("/contact/")).toBe("/otoden/contact.html");
    expect(bySource.get("/spotlight")).toBe("/otoden/spotlight.html");
    expect(bySource.get("/spotlight/")).toBe("/otoden/spotlight.html");
  });
});
