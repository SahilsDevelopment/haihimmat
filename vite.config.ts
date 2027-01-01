import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function entriesData(): Plugin {
  const source = path.resolve("data/entries.json");
  return {
    name: "entries-data",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (url === "/data/entries.json" || url.endsWith("/data/entries.json")) {
          res.setHeader("Content-Type", "application/json");
          res.end(readFileSync(source));
          return;
        }
        next();
      });
    },
    writeBundle() {
      mkdirSync("dist/data", { recursive: true });
      copyFileSync(source, "dist/data/entries.json");
    },
  };
}

export default defineConfig({
  base: process.env.PAGES_BASE || "./",
  plugins: [react(), entriesData()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
