import mongoose from "mongoose";
export function connectDatabase(
  uri: string,
  {
    connect,
    configure,
    windows,
  }: {
    connect: () => Promise<unknown>;
    configure: () => void;
    windows: boolean;
  } = {
    connect: () => mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 }),
    configure: () => {},
    windows: process.platform === "win32",
  },
) {
  return connect();
}
