/**
 * UI guard rail: loads every page of the built app in a real browser, in light and
 * dark themes at desktop and phone sizes, and fails on:
 *   - any axe-core violation (WCAG 2.x A/AA, incl. colour contrast)
 *   - horizontal page overflow
 *   - uncaught page errors
 *
 * Usage:  pnpm build && pnpm ui:audit
 * Env:    CHROME_PATH   path to Chrome/Chromium (auto-detected if unset)
 *         PORT          port for the temporary server (default 3970)
 *         UI_AUDIT_PAGES  comma list of paths to limit the run, e.g. "/,/india"
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import puppeteer from "puppeteer-core";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PORT = process.env.PORT ?? "3970";
const BASE = `http://localhost:${PORT}`;

const PAGES = [
  "/", "/india", "/india/sectors", "/india/scanner", "/crypto", "/crypto/scanner", "/us",
  "/assets/RELIANCE", "/historical", "/patterns", "/commodities", "/watchlists",
  "/alerts", "/journal", "/settings", "/notifications",
];
const only = process.env.UI_AUDIT_PAGES?.split(",");
const pages = only ? PAGES.filter(p => only.includes(p)) : PAGES;

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900, mobile: false },
  { name: "mobile", width: 390, height: 844, mobile: true },
];
const THEMES = ["dark", "light"];

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  const found = candidates.find(existsSync);
  if (!found) throw new Error("Chrome not found. Set CHROME_PATH.");
  return found;
}

if (!existsSync("dist/index.js")) {
  console.error("dist/index.js not found. Run `pnpm build` first.");
  process.exit(2);
}

const server = spawn("node", ["dist/index.js"], {
  env: { ...process.env, PORT, NODE_ENV: "production" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", d => (serverLog += d));
server.stderr.on("data", d => (serverLog += d));
const stopServer = () => { try { server.kill(); } catch { /* already gone */ } };
process.on("exit", stopServer);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/api/health`)).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error(`Server did not become healthy.\n${serverLog.slice(0, 800)}`);
}

const failures = [];
let browser;
try {
  await waitForServer();
  browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu"],
  });

  for (const theme of THEMES) {
    for (const vp of VIEWPORTS) {
      for (const path of pages) {
        const label = `${theme}/${vp.name} ${path}`;
        const page = await browser.newPage();
        try {
          await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.mobile, hasTouch: vp.mobile });
          await page.setBypassCSP(true);
          await page.evaluateOnNewDocument(t => {
            localStorage.setItem("pulseflow_preferences", JSON.stringify({ theme: t }));
          }, theme);
          const errors = [];
          page.on("pageerror", e => errors.push(String(e.message).slice(0, 160)));
          await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 45000 });
          await new Promise(r => setTimeout(r, 2500)); // let data arrive
          // Colours read mid-fade give false contrast failures, so wait for animations to end.
          await page.evaluate(async () => {
            const deadline = Date.now() + 8000;
            const running = () => document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity && a.playState === "running");
            // framer-motion fades through inline opacity, which getAnimations() does not report.
            const fading = () => [...document.querySelectorAll("main [style*='opacity']")].some(el => {
              const o = parseFloat(getComputedStyle(el).opacity);
              return o > 0 && o < 1;
            });
            while ((running().length || fading()) && Date.now() < deadline) await new Promise(r => setTimeout(r, 200));
          });
          await page.addScriptTag({ content: AXE });
          const result = await page.evaluate(async () => {
            const axeResult = await window.axe.run(document, {
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
            });
            return {
              violations: axeResult.violations.map(v => ({
                id: v.id, impact: v.impact, count: v.nodes.length,
                sample: v.nodes.slice(0, 3).map(n => `${n.html.slice(0, 150)} :: ${(n.any[0]?.message ?? "").slice(0, 170)}`).join(" | "),
              })),
              overflow: document.documentElement.scrollWidth - window.innerWidth,
            };
          });
          for (const v of result.violations) failures.push(`${label}: axe ${v.id} x${v.count} (${v.impact}) ${v.sample}`);
          if (result.overflow > 1) failures.push(`${label}: horizontal overflow of ${result.overflow}px`);
          for (const e of errors) failures.push(`${label}: page error: ${e}`);
          console.log(`${failures.some(f => f.startsWith(label)) ? "FAIL" : "ok  "} ${label}`);
        } catch (err) {
          failures.push(`${label}: ${err.message}`);
          console.log(`FAIL ${label}`);
        } finally {
          await page.close();
        }
      }
    }
  }
} finally {
  await browser?.close();
  stopServer();
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):`);
  for (const f of failures) console.error(" - " + f);
  process.exit(1);
}
console.log("\nUI audit passed.");
