import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatMoney } from "../src/config";
import { projectedRank, rankEntries, topPage, type Entry } from "../src/rank";

const sample = JSON.parse(readFileSync("data/entries.json", "utf8")) as Entry[];

describe("ranking", () => {
  it("sorts by total descending and renumbers ranks from 1", () => {
    const ranked = rankEntries(sample);
    expect(ranked.map((entry) => entry.rank)).toEqual(ranked.map((_, index) => index + 1));
    for (let i = 1; i < ranked.length; i += 1) {
      expect(ranked[i - 1].amount).toBeGreaterThanOrEqual(ranked[i].amount);
    }
    expect(ranked[0]?.name).toBe("Kiran Solace");
  });

  it("breaks ties with the earlier timestamp", () => {
    const ranked = rankEntries(sample);
    expect(ranked[1]?.id).toBe("oren-vale");
    expect(ranked[2]?.id).toBe("mira-solenne");
    expect(ranked[1]?.amount).toBe(ranked[2]?.amount);
  });

  it("reorders and renumbers when an amount in the JSON changes", () => {
    const edited = sample.map((entry) =>
      entry.id === "sable-orin" ? { ...entry, amount: 200000 } : entry,
    );
    const ranked = rankEntries(edited);
    expect(ranked[0]?.id).toBe("sable-orin");
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.rank).toBe(2);
    expect(ranked.find((entry) => entry.id === "kiran-solace")?.rank).toBe(2);
  });

  it("pages the top 20 as 10 rows across 2 pages", () => {
    const ranked = rankEntries(sample);
    expect(topPage(ranked, 1)).toHaveLength(10);
    expect(topPage(ranked, 2)).toHaveLength(10);
    expect(topPage(ranked, 1)[0]?.rank).toBe(1);
    expect(topPage(ranked, 2)[0]?.rank).toBe(11);
  });

  it("ranks a period by that period's sample total", () => {
    const ranked = rankEntries(sample, "week");
    expect(ranked[0]?.id).toBe("mira-solenne");
    expect(ranked[0]?.displayAmount).toBe(51000);
  });

  it("projects the rank after an added amount", () => {
    expect(projectedRank(sample, 36500 + 70000, "2026-11-18T12:40:00.000Z", "nia-calder")).toBe(2);
  });

  it("formats rupees with Indian grouping from the currency config", () => {
    expect(formatMoney(180000)).toContain("1,80,000");
  });
});
