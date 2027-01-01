import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8");
const html = readFileSync("index.html", "utf8");

describe("layout safeguards", () => {
  it("keeps content cards free of backdrop-filter so full-page captures stay readable", () => {
    const glassBlock = css.match(/\.glass \{[\s\S]*?\}/)?.[0] ?? "";
    expect(glassBlock).toContain("background: var(--glass)");
    expect(glassBlock).not.toContain("backdrop-filter");
  });

  it("clips decorative parallax layers and keeps them out of the hit target", () => {
    const spaceBlock = css.match(/\.space \{[\s\S]*?\}/)?.[0] ?? "";
    expect(spaceBlock).toContain("pointer-events: none");
    expect(spaceBlock).toContain("overflow: hidden");
    expect(spaceBlock).toContain("position: absolute");
  });

  it("reserves mobile space for the tab bar and safe area", () => {
    expect(html).toContain("viewport-fit=cover");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("--tabbar-height");
  });

  it("exposes landing copy when JavaScript is off", () => {
    expect(html).toContain("<noscript>");
    expect(html).toContain("Pricing and rules");
    expect(html).toContain("Payments are not open in this preview.");
  });
});
