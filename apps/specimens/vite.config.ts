import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: "0.0.0.0" },
  // The generated shadcn registry lives in the workspace-root `public/` so that
  // `shadcn build` and the deployed site publish the same files.
  publicDir: new URL("../../public", import.meta.url).pathname,
  resolve: {
    alias: [
      {
        find: /^@opencoven\/ui\/(globals|coven)\.css$/,
        replacement: new URL(
          "../../packages/ui/src/styles/$1.css",
          import.meta.url,
        ).pathname,
      },
      {
        find: "@opencoven/ui",
        replacement: new URL("../../packages/ui/src", import.meta.url).pathname,
      },
    ],
  },
  build: {
    sourcemap: true,
  },
});
