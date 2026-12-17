import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// During development the frontend calls /api/... and Vite forwards those
// requests to the backend, so no CORS setup is needed.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: {
      port: Number(env.VITE_PORT) || 5173,
      proxy: {
        "/api": {
          target: env.VITE_BACKEND_URL || "http://localhost:5000",
          changeOrigin: true
        }
      }
    }
  };
});
