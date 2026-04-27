import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV = process.env.NODE_ENV || "development";
process.env.NEXT_DIST_DIR = process.env.NEXT_DIST_DIR || ".next-direct";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "..");
const webDir = path.join(rootDir, "apps", "web");
const requireFromWeb = createRequire(path.join(webDir, "package.json"));
const { startServer } = requireFromWeb("next/dist/server/lib/start-server");

const port = Number(process.env.PORT || process.argv[2] || 3000);
const hostname = process.env.HOSTNAME || "localhost";

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid port: ${String(process.env.PORT || process.argv[2])}`);
}

console.log(`[kexport] Starting web dev server`);
console.log(`[kexport] App: ${webDir}`);
console.log(`[kexport] URL: http://${hostname}:${port}`);

await startServer({
  dir: webDir,
  hostname,
  port,
  isDev: true,
  allowRetry: false,
  minimalMode: false,
});
