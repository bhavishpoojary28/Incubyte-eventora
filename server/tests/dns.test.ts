import child from "node:child_process";
import resolver from "node:dns";
import { useAdapterDns, connectDatabase } from "../src/database";
test("retry SRV resolution only on Windows loopback query refusal", async () => {
  const connect = jest
    .fn()
    .mockRejectedValueOnce({ code: "ECONNREFUSED", syscall: "querySrv" })
    .mockResolvedValue(undefined);
  const configure = jest.fn();
  await connectDatabase("mongodb+srv://example.invalid/events", {
    connect,
    configure,
    windows: true,
  });
  expect(configure).toHaveBeenCalledTimes(1);
  expect(connect).toHaveBeenCalledTimes(2);
});
test("never retry authentication failures", async () => {
  const error = { code: 8000 };
  const configure = jest.fn();
  await expect(
    connectDatabase("mongodb+srv://example.invalid/db", {
      connect: jest.fn().mockRejectedValue(error),
      configure,
      windows: true,
    }),
  ).rejects.toBe(error);
  expect(configure).not.toHaveBeenCalled();
});

test("read active adapter DNS without loading slow Windows networking cmdlets", () => {
  const shell = jest.spyOn(child, "execFileSync").mockReturnValue("192.0.2.1");
  const dns = jest
    .spyOn(resolver, "setServers")
    .mockImplementation(() => undefined);
  try {
    useAdapterDns();
    expect(shell.mock.calls[0]?.[1]).toContainEqual(
      expect.stringContaining("GetAllNetworkInterfaces"),
    );
    expect(dns).toHaveBeenCalledWith(["192.0.2.1"]);
  } finally {
    jest.restoreAllMocks();
  }
});
