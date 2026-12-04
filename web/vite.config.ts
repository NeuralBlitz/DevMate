import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5000,
    // Allow only explicitly configured extra hosts. Vite still permits localhost and IPs.
    allowedHosts: (process.env.DEVMATE_VITE_ALLOWED_HOSTS || "")
      .split(",").map(host => host.trim()).filter(Boolean),
  },
});
