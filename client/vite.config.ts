import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Tailwind runs through PostCSS (see postcss.config.js + tailwind.config.js).
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Keep the admin panel (editor, drag & drop) out of the public site's first download.
        manualChunks: { editor: ["@tiptap/react", "@tiptap/starter-kit", "@tiptap/extension-link"], dnd: ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"] },
      },
    },
  },
});
