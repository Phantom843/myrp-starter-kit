import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// "pages" is the online demo: https://phantom843.github.io/myrp-starter-kit/
export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/myrp-starter-kit/" : "/",
  plugins: [react()],
  build: {
    outDir: mode === "pages" ? "dist-pages" : "dist",
    assetsInlineLimit: 0,   // the Content-Security-Policy allows files, not data: fonts
  },
  // changeOrigin off: the API compares Origin with Host to refuse forms from other sites.
  server: { proxy: { "/api": { target: "http://127.0.0.1:3200", changeOrigin: false } } },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
}));
