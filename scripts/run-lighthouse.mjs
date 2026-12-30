import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const execFileAsync = promisify(execFile);
const url = process.env.OFFDUE_LH_URL || "http://127.0.0.1:3100/signin";
const outDir = resolve(process.cwd(), process.env.OFFDUE_LH_OUT_DIR || "docs/evidence/lighthouse");
mkdirSync(outDir, { recursive: true });

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function runAudit(device, runIndex) {
  const outPath = resolve(outDir, `${device}-run-${runIndex}.json`);
  const chromePath = "C:\\Users\\balashanmugam\\AppData\\Local\\ms-playwright\\chromium-1208\\chrome-win64\\chrome.exe";
  const args = [
    "--yes",
    "lighthouse@12.8.2",
    url,
    "--output=json",
    `--output-path=${outPath}`,
    "--only-categories=performance,accessibility,best-practices",
    "--chrome-flags=--headless=new --no-sandbox --disable-gpu",
    "--quiet",
  ];
  if (device === "desktop") {
    args.push("--preset=desktop");
  }
  await execFileAsync(process.platform === "win32" ? "npx.cmd" : "npx", args, {
    env: { ...process.env, CHROME_PATH: chromePath },
    maxBuffer: 20 * 1024 * 1024,
    shell: process.platform === "win32",
  });
  const json = JSON.parse(readFileSync(outPath, "utf8"));
  return {
    run: runIndex,
    device,
    lighthouseVersion: json.lighthouseVersion,
    performance: Math.round((json.categories.performance?.score ?? 0) * 100),
    accessibility: Math.round((json.categories.accessibility?.score ?? 0) * 100),
    bestPractices: Math.round((json.categories["best-practices"]?.score ?? 0) * 100),
    lcpMs: Math.round(json.audits["largest-contentful-paint"]?.numericValue ?? 0),
    cls: Number((json.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(4)),
    tbtMs: Math.round(json.audits["total-blocking-time"]?.numericValue ?? 0),
  };
}

const results = { url, timestamp: new Date().toISOString(), mobile: [], desktop: [] };
for (const device of ["mobile", "desktop"]) {
  for (let i = 1; i <= 3; i += 1) {
    console.log(`Running Lighthouse ${device} run ${i}/3 against ${url}...`);
    const r = await runAudit(device, i);
    results[device].push(r);
    console.log(JSON.stringify(r));
  }
}

const summary = {
  url,
  timestamp: results.timestamp,
  mobile: {
    runs: results.mobile,
    median: {
      performance: median(results.mobile.map((x) => x.performance)),
      accessibility: median(results.mobile.map((x) => x.accessibility)),
      bestPractices: median(results.mobile.map((x) => x.bestPractices)),
      lcpMs: median(results.mobile.map((x) => x.lcpMs)),
      cls: median(results.mobile.map((x) => x.cls)),
      tbtMs: median(results.mobile.map((x) => x.tbtMs)),
    },
  },
  desktop: {
    runs: results.desktop,
    median: {
      performance: median(results.desktop.map((x) => x.performance)),
      accessibility: median(results.desktop.map((x) => x.accessibility)),
      bestPractices: median(results.desktop.map((x) => x.bestPractices)),
      lcpMs: median(results.desktop.map((x) => x.lcpMs)),
      cls: median(results.desktop.map((x) => x.cls)),
      tbtMs: median(results.desktop.map((x) => x.tbtMs)),
    },
  },
};

writeFileSync(resolve(outDir, "summary.json"), JSON.stringify(summary, null, 2));
console.log("MEDIAN SUMMARY:", JSON.stringify(summary, null, 2));
