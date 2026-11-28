import { cpSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const workspaceUrl = new URL(process.env.NEXT_PUBLIC_WORKSPACE_URL ?? "about:blank");
if (!["http:", "https:"].includes(workspaceUrl.protocol) || workspaceUrl.username || workspaceUrl.password ||
    (workspaceUrl.protocol !== "https:" && !["127.0.0.1", "localhost"].includes(workspaceUrl.hostname))) {
  throw new Error("Set NEXT_PUBLIC_WORKSPACE_URL to your manager workspace origin.");
}

cpSync(new URL("../frontend/public/", import.meta.url), new URL("../landing/public/", import.meta.url), { recursive: true });
const require = createRequire(import.meta.url);
const next = require.resolve("next/dist/bin/next");
const landingPath = fileURLToPath(new URL("../landing/", import.meta.url));
const result = spawnSync(process.execPath, [next, "build", landingPath], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_WORKSPACE_URL: workspaceUrl.origin },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
