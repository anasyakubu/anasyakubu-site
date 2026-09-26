// Vercel serverless entry (plain JS so Vercel never has to compile TypeScript
// or resolve the ".js" -> ".ts" imports the source uses).
//
// `vercel.json` runs `npm run build` first (src/ -> dist/), and this file just
// re-exports the serverless handler that src/app.ts default-exports: it lazily
// connects to Mongo (connection cached across warm invocations) and forwards
// the request to the Express app. Do NOT use src/index.ts on Vercel: that file
// starts a long-running listener; serverless needs a handler.
//
// NOTE: this entry is only used when the Vercel project's Root Directory is
// set to `server`. If Root Directory is the repo root, Vercel ignores this
// folder and auto-detects src/app.ts as the entry instead — which also works,
// because app.ts default-exports the same handler.
export { default } from "../dist/app.js";
