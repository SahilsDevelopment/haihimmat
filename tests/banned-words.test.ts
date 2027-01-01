import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const payment = /razorpay|RAZORPAY_KEY|checkout\.razorpay/i;

function walk(target: string): string[] {
  const info = statSync(target);
  if (info.isFile()) return [target];
  return readdirSync(target).flatMap((entry) => walk(path.join(target, entry)));
}

describe("banned words", () => {
  it("does not ship banned words in source or the static build", () => {
    if (!existsSync("dist/index.html")) {
      execFileSync("npx", ["vite", "build"], { stdio: "inherit" });
    }
    const output = execFileSync("node", ["scripts/check-banned-words.mjs"], { encoding: "utf8" });
    expect(output).toContain("banned-word check passed");
  });

  it("ships no payment checkout code or keys", () => {
    const files = ["src", "data", "index.html", "public"].flatMap((root) => walk(root));
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(payment);
    }
  });
});
