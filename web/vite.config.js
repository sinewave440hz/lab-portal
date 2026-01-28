import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    "import.meta.env.LOCATION_OPTIONS": JSON.stringify(process.env.LOCATION_OPTIONS || "")
  },
  server: {
    port: 5173,
    host: "127.0.0.1"
  }
});
