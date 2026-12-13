import mongoose from "mongoose";
import { execFileSync } from "node:child_process";
import { getServers, setServers } from "node:dns";
import { isIPv4 } from "node:net";
function useAdapterDns() {
  const command =
    "Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | ForEach-Object { $_.DNSServer | Where-Object AddressFamily -eq 2 | ForEach-Object ServerAddresses }";
  const result = execFileSync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", command],
    {
      windowsHide: true,
      encoding: "utf8",
      timeout: 15000,
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  const servers = result.split(/\s+/).filter(isIPv4);
  if (!servers.length) throw new Error("No active DNS adapter");
  setServers(servers);
}
interface ConnectionOptions {
  connect: () => Promise<unknown>;
  configure: () => void;
  windows: boolean;
}
export async function connectDatabase(
  uri: string,
  options: ConnectionOptions = {
    connect: () => mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 }),
    configure: useAdapterDns,
    windows:
      process.platform === "win32" &&
      getServers().every((s) => s === "127.0.0.1" || s === "::1"),
  },
) {
  try {
    await options.connect();
  } catch (error) {
    const failure = error as NodeJS.ErrnoException;
    if (
      !options.windows ||
      !uri.startsWith("mongodb+srv://") ||
      failure.code !== "ECONNREFUSED" ||
      !["querySrv", "queryTxt"].includes(failure.syscall ?? "")
    )
      throw error;
    options.configure();
    await options.connect();
  }
}
