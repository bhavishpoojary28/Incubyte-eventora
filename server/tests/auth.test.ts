import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
test("authentication integration suite in native Node", async () => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--import", "tsx", "--test", resolve(__dirname, "auth.integration.ts")],
    { timeout: 55000 },
  );
  expect(stdout).toContain("fail 0");
});
