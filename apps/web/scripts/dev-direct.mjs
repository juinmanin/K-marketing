import { startServer } from "next/dist/server/lib/start-server";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(__dirname, "..");
const portArgIndex = process.argv.findIndex((arg) => arg === "-p" || arg === "--port");
const port =
  portArgIndex >= 0 && process.argv[portArgIndex + 1]
    ? Number(process.argv[portArgIndex + 1])
    : Number(process.env.PORT || 3000);
const hostname = process.env.HOSTNAME || "localhost";

await startServer({
  dir,
  port,
  hostname,
  isDev: true,
  allowRetry: false,
  keepAliveTimeout: undefined,
});
