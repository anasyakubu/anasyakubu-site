import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Tailwind runs through PostCSS (see postcss.config.js + tailwind.config.js).
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      // The full Lucide set, loaded on demand by components/ui/Icon.tsx. It points at the package's
      // CommonJS build so it stays a separate chunk while the bundled icons are tree-shaken from the ESM build.
      "@lucide-all": fileURLToPath(new URL("./node_modules/react-icons/lu/index.js", import.meta.url)),
    },
  },
  build: isSsrBuild ? {} : {
    rollupOptions: {
      output: {
        // Keep the admin panel (editor, drag & drop) out of the public site's first download.
        // (Function form, so shared dependencies such as React stay in the main chunk.)
        manualChunks(id) {
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/.test(id) || id.includes("commonjsHelpers")) return "react";
          if (/node_modules[\\/](@tiptap|prosemirror-|orderedmap|rope-sequence|w3c-keyname|linkifyjs)/.test(id)) return "editor";
          if (/node_modules[\\/]@dnd-kit/.test(id)) return "dnd";
        },
      },
    },
  },
}));
