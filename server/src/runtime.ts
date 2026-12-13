import mongoose from "mongoose";
import { once } from "node:events";
import { promisify } from "node:util";
import { createApp } from "./app";
export async function start(port: number, uri: string, secret: string) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    const server = createApp(secret).listen(port);
    await once(server, "listening");
    async function stop() {
      try {
        await promisify(server.close.bind(server))();
      } finally {
        await mongoose.disconnect();
      }
    }
    return { server, stop };
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
}
