import { createApp } from "./app";
export async function start(port: number, uri: string) {
  void uri;
  const server = createApp().listen(port);
  return {
    server,
    stop: async () => {
      server.close();
    },
  };
}
