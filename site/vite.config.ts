import { defineConfig } from "vite";

// Relative base so the same build works locally and on GitHub Pages project sites
// (e.g. https://amai100.github.io/diy.github.io/).
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
    target: "es2022",
  },
  server: {
    host: "127.0.0.1",
    port: 4188,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4188,
    strictPort: true,
  },
});
