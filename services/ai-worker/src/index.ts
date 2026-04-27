import { createWorker } from "./worker";

async function main() {
  console.log("🤖 KExport AI Worker starting...");
  const worker = await createWorker();
  console.log("✅ AI Worker listening on queue: ai:generate");

  // Graceful shutdown
  process.on("SIGTERM", async () => {
    console.log("🛑 Shutting down AI Worker...");
    await worker.close();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error("❌ AI Worker failed to start:", err);
  process.exit(1);
});
