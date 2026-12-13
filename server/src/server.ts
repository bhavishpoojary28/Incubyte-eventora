import { readConfig } from "./config";
import { start } from "./runtime";
async function main() {
  const config = readConfig(process.env);
  const runtime = await start(config.port, config.uri, config.jwtSecret);
  console.log("Eventora listening on port", config.port);
  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => process.exit(1), 15000);
    deadline.unref();
    void runtime.stop().catch(() => {
      console.error("Shutdown failed");
      process.exitCode = 1;
    });
  }
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
void main().catch(() => {
  console.error(
    "Startup failed. Check NODE_ENV, PORT, MONGODB_URI and database availability.",
  );
  process.exitCode = 1;
});
