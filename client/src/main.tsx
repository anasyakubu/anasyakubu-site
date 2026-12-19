import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { loadIconSet } from "./components/ui/Icon";

const root = document.getElementById("root")!;
const app = <StrictMode><App /></StrictMode>;
const prerendered = !!window.__AY_DATA__ && root.hasChildNodes();

if (prerendered) {
  // The page was prerendered at build time: take over the existing HTML instead of re-drawing it.
  // If the page used icons outside the bundled set, fetch them first so the markup matches.
  const ready = window.__AY_DATA__?.["icons:extra"] ? loadIconSet() : Promise.resolve();
  ready.finally(() => hydrateRoot(root, app));
} else {
  createRoot(root).render(app);
}
