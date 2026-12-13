import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  server: {
    proxy: {
      "/api": "http://127.0.0.1:" + (process.env.EVENTORA_API_PORT ?? "5000"),
    },
  },
  plugins: [react(), tailwind()],
  test: { environment: "jsdom" },
});
