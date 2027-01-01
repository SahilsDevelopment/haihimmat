import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const distIndex = path.resolve("dist/index.html");
if (!existsSync(distIndex)) {
  console.error("dist/index.html is missing; run the production build first");
  process.exit(1);
}

const html = readFileSync(distIndex, "utf8");
const baseMatch = html.match(/(?:src|href)="(\/[^"]*\/)assets\//);
const basePath = baseMatch ? baseMatch[1] : "/";

function chromePath() {
  return [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].find((candidate) => candidate && existsSync(candidate));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((err) => (err ? reject(err) : resolve(port)));
    });
    server.on("error", reject);
  });
}

function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok || res.status === 404) {
          resolve();
          return;
        }
      } catch {
        // preview is still starting
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error(`preview server did not start at ${url}`));
        return;
      }
      setTimeout(tick, 150);
    };
    tick();
  });
}

function regionHasInk(png, box) {
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(png.width, Math.ceil(box.x + box.width));
  const y1 = Math.min(png.height, Math.ceil(box.y + box.height));
  let dark = 0;
  let samples = 0;
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const idx = (png.width * y + x) << 2;
      const lum = 0.2126 * png.data[idx] + 0.7152 * png.data[idx + 1] + 0.0722 * png.data[idx + 2];
      if (lum < 90) dark += 1;
      samples += 1;
    }
  }
  return { dark, samples, ratio: samples ? dark / samples : 0 };
}

async function documentBox(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      x: rect.x + window.scrollX,
      y: rect.y + window.scrollY,
      width: rect.width,
      height: rect.height,
      text: el.innerText,
    };
  }, selector);
}

async function assertPageContent(page, baseUrl, hash, heading) {
  await page.goto(`${baseUrl}${hash}`, { waitUntil: "networkidle" });
  await page.waitForSelector(".app");
  const headingLoc = page.getByRole("heading", { name: heading });
  await headingLoc.waitFor({ state: "visible" });
  const shot = PNG.sync.read(await page.screenshot({ fullPage: true }));
  const box = await documentBox(page, "h1, h2");
  if (!box) throw new Error(`${hash || "/"} is missing a heading`);
  const ink = regionHasInk(shot, box);
  if (ink.dark < 8) {
    throw new Error(`${hash || "/"} heading looks blank in a full-page capture (${ink.dark} dark samples)`);
  }
}

const port = await freePort();
const preview = spawn(
  process.execPath,
  [path.resolve("node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { stdio: "pipe" },
);

const origin = `http://127.0.0.1:${port}`;
const baseUrl = `${origin}${basePath}`;

try {
  await waitForServer(baseUrl);
  const executablePath = chromePath();
  const browser = await chromium.launch({
    executablePath,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const desktop = await browser.newContext({
      viewport: { width: 820, height: 900 },
      colorScheme: "light",
    });
    const page = await desktop.newPage();
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      localStorage.setItem("haihimmat.theme", "light");
      document.documentElement.dataset.theme = "light";
    });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector(".landing");

    const pricing = page.getByRole("heading", { name: "Pricing and rules" });
    await pricing.waitFor({ state: "visible" });
    const pricingText = await page.locator(".landing .section.glass.card").innerText();
    if (!pricingText.includes("Minimum add amount") || !pricingText.includes("Payments are not open")) {
      throw new Error("pricing card text is missing from the landing page");
    }

    const fullPage = PNG.sync.read(await page.screenshot({ fullPage: true }));
    const cardBox = await documentBox(page, ".landing .section.glass.card");
    if (!cardBox) throw new Error("pricing card was not found");
    const cardInk = regionHasInk(fullPage, cardBox);
    if (cardInk.dark < 40) {
      throw new Error(`pricing card looks blank in a full-page capture (${cardInk.dark} dark samples)`);
    }

    const glassFilter = await page.locator(".landing .section.glass.card").evaluate((el) => getComputedStyle(el).backdropFilter);
    if (glassFilter && glassFilter !== "none") {
      throw new Error(`pricing card still uses backdrop-filter: ${glassFilter}`);
    }

    const space = await page.locator(".space").evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        ariaHidden: el.getAttribute("aria-hidden"),
        pointerEvents: cs.pointerEvents,
        overflow: cs.overflow,
        position: cs.position,
      };
    });
    if (space.ariaHidden !== "true" || space.pointerEvents !== "none" || space.overflow !== "hidden") {
      throw new Error(`parallax layer is not safely contained: ${JSON.stringify(space)}`);
    }

    await assertPageContent(page, baseUrl, "#/board", "Top 20");
    await assertPageContent(page, baseUrl, "#/add", "Add to your total");
    await assertPageContent(page, baseUrl, "#/account", "Account");
    await assertPageContent(page, baseUrl, "#/legal/terms", "Terms of use");
    await desktop.close();

    const reduced = await browser.newContext({
      viewport: { width: 820, height: 900 },
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    const reducedPage = await reduced.newPage();
    await reducedPage.goto(baseUrl, { waitUntil: "networkidle" });
    await reducedPage.getByRole("heading", { name: "Pricing and rules" }).waitFor({ state: "visible" });
    const reducedShot = PNG.sync.read(await reducedPage.screenshot({ fullPage: true }));
    const reducedBox = await documentBox(reducedPage, ".landing .section.glass.card");
    if (!reducedBox || regionHasInk(reducedShot, reducedBox).dark < 40) {
      throw new Error("pricing card is blank with prefers-reduced-motion");
    }
    await reduced.close();

    const noJs = await browser.newContext({
      viewport: { width: 820, height: 900 },
      javaScriptEnabled: false,
    });
    const noJsPage = await noJs.newPage();
    await noJsPage.goto(baseUrl, { waitUntil: "domcontentloaded" });
    const noJsText = await noJsPage.locator("noscript").innerText();
    if (!noJsText.includes("Pricing and rules") || !noJsText.includes("Payments are not open")) {
      throw new Error("noscript fallback does not expose the pricing copy");
    }
    await noJs.close();

    const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      colorScheme: "light",
    });
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(`${baseUrl}#/board`, { waitUntil: "networkidle" });
    await mobilePage.waitForSelector(".row");
    await mobilePage.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const lastRow = await mobilePage.locator(".row").last().boundingBox();
    const tabbar = await mobilePage.locator(".tabbar").boundingBox();
    if (!lastRow || !tabbar) throw new Error("mobile board is missing the last row or tab bar");
    if (lastRow.y + lastRow.height > tabbar.y - 4) {
      throw new Error("last board row is covered by the mobile tab bar");
    }
    await mobile.close();
  } finally {
    await browser.close();
  }

  console.log("visibility check passed");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  preview.kill("SIGTERM");
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      preview.kill("SIGKILL");
      resolve();
    }, 2000);
    preview.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}
