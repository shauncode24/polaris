import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  envDir: path.resolve(import.meta.dirname, ".."),
  server: {
    watch: {
      usePolling: true,
    },
  },
});