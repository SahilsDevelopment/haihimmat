import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Entry } from "../src/rank";

const sample = JSON.parse(readFileSync("data/entries.json", "utf8")) as Entry[];

describe("sample entries", () => {
  it("ships at least 20 obviously fictional preview entries with the required fields", () => {
    expect(sample.length).toBeGreaterThanOrEqual(20);
    for (const entry of sample) {
      expect(entry.id).toBeTruthy();
      expect(entry.name).toBeTruthy();
      expect(entry.handle.startsWith("@")).toBe(true);
      expect(entry.message.toLowerCase()).toMatch(/sample|preview|fictional|placeholder|made-up|invented|not a real/);
      expect(typeof entry.link).toBe("string");
      expect(typeof entry.avatar).toBe("string");
      expect(entry.amount).toBeGreaterThan(0);
      expect(entry.weekAmount).toBeGreaterThan(0);
      expect(entry.monthAmount).toBeGreaterThan(0);
      expect(entry.yearAmount).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(entry.timestamp))).toBe(false);
    }
  });
});
