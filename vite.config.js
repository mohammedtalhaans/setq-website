import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      input: {
        home: "index.html",
        lab: "lab.html",
        privacy: "website-privacy.html",
      },
    },
  },
});
