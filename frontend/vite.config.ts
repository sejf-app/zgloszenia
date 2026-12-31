import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Dwie osobne strony: skrzynka firmy i formularz dla klientów.
  appType: "mpa",
  build: { rolldownOptions: { input: ["index.html", "kontakt.html"] } },
  // Tylko dla npm run dev: w Dockerze to samo robi nginx.
  server: { proxy: { "/api": "http://localhost:8000" } },
});
