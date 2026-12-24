import { mountNavTabs } from "./arc-tabs/nav.js";

// Tab strips. The navbar's three links are plain links with a gliding pill, built by arc-tabs/nav.js (no React). The other
// groups (updates views, card stack filters, EMI schedule) are uiarc tabs, and only the pages that have one
// load that bundle (assets/arc-tabs-app.js, about 120 KB compressed).
// Bump APP_VERSION whenever arc-tabs-app.js is rebuilt (pnpm build:tabs).
const APP_VERSION = "3";

mountNavTabs();
if (document.querySelector('[data-arc-tabs]:not([data-arc-tabs="nav"])')) {
  // A full URL, so esbuild leaves this import alone instead of trying to bundle it.
  const app = new URL("./arc-tabs-app.js?v=" + APP_VERSION, import.meta.url).href;
  import(app);
}
