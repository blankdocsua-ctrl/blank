import { spawn } from "node:child_process";
import { loadProductionEnv, validateSiteUrl } from "./env.mjs";

const env = await loadProductionEnv();
let siteUrl;
try {
  siteUrl = validateSiteUrl(env.NEXT_PUBLIC_SITE_URL);
} catch (error) {
  console.error(`\n[build:prod] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}

env.NEXT_PUBLIC_SITE_URL = siteUrl;
console.log(`[build:prod] Публічна адреса: ${siteUrl}`);

const child = spawn("npm run build", {
  stdio: "inherit",
  env,
  shell: true,
});

child.on("error", (error) => {
  console.error(`[build:prod] Не вдалося запустити збірку: ${error.message}`);
  process.exit(1);
});
child.on("exit", (code) => process.exit(code ?? 1));
