import { execFile } from "node:child_process";
import { promisify } from "node:util";
test("booking integration suite in native Node", async () => {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--import", "tsx", "--test", "tests/booking.integration.ts"],
    { timeout: 55000 },
  );
  expect(stdout).toContain("fail 0");
});
