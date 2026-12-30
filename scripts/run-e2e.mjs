import { spawn, spawnSync } from "node:child_process";

const port = Number(process.env.OFFDUE_TEST_PORT || "3000");
const baseUrl = `http://127.0.0.1:${port}`;
const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";
const npxCmd = isWin ? "npx.cmd" : "npx";

const env = {
  ...process.env,
  NEXT_PUBLIC_USE_FIREBASE_EMULATOR: "true",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-offdue",
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-offdue-api-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "localhost",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:000000000000:web:demo-offdue",
  NEXT_PUBLIC_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  NEXT_PUBLIC_OFFDUE_WORKSPACE_ID: "home",
  OFFDUE_TEST_URL: baseUrl,
};

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit", shell: isWin, env, ...opts });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(" ")} exited with ${code}`));
    });
  });
}

async function waitForServer(url, timeoutMs = 45_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const skipBuild = process.argv.includes("--skip-build");
if (!skipBuild) {
  await run(npmCmd, ["run", "build"]);
}

const server = spawn(npxCmd, ["next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  stdio: "inherit",
  shell: isWin,
  env,
});

let exitCode = 0;
try {
  await waitForServer(`${baseUrl}/signin`);
  await run(npxCmd, ["playwright", "test"]);
} catch (err) {
  console.error(err);
  exitCode = 1;
} finally {
  if (isWin && server.pid) {
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  } else {
    server.kill("SIGTERM");
  }
}

process.exit(exitCode);
