import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("mirrored site files", () => {
  it("contains all required route html files", () => {
    const root = process.cwd();
    const pages = ["home", "company", "work", "people", "contact", "spotlight"];

    for (const page of pages) {
      expect(existsSync(join(root, "public", "otoden", `${page}.html`))).toBe(true);
    }
  });

  it("contains core css and js assets", () => {
    const root = process.cwd();

    expect(existsSync(join(root, "public", "assets", "css", "common.min.css"))).toBe(true);
    expect(existsSync(join(root, "public", "assets", "js", "common.js"))).toBe(true);
  });
});
