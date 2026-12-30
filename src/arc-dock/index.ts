// Phone navbar: the arc dock (beUI Arc Dock, MIT, github.com/starc007/ui-components, ported to plain DOM).
// Four pages (Home, Reviews, Updates, Support) sit round a raised orange button that fans out three quick
// actions (Search, Explore, Pay bill). It replaces the floating tab bar at 640px and below; wider screens
// keep the top bar. header.css hides the old tab bar while this runs; on any error the old bar comes back.
// Build: pnpm build:dock -> assets/arc-dock.js (bump its ?v= on every page after a rebuild).
import { TABS, third, TOOLS } from "./geometry";
import { iconSVG, type IconId } from "./icons";
import { machine } from "./motion";
import { styles } from "./styles";
import { surfaceSVG } from "./surface";

type Page = { id: string; label: string; icon: IconId; href: string; nav?: string };
type Action = { id: string; label: string; icon: IconId };

const SITE = "https://avhishek.in";
const PAGES: Page[] = [
  { id: "home", label: "Home", icon: "home", href: SITE + "/" },
  { id: "reviews", label: "Reviews", icon: "reviews", href: SITE + "/card-reviews", nav: "reviews" },
  { id: "updates", label: "Updates", icon: "updates", href: SITE + "/updates", nav: "updates" },
  { id: "support", label: "Support", icon: "support", href: SITE + "/bank-support", nav: "support" },
];
const ACTIONS: Action[] = [
  { id: "search", label: "Search the site", icon: "search" },
  { id: "explore", label: "Explore my cards and tools", icon: "explore" },
  { id: "pay", label: "Pay your card bill", icon: "pay" },
];

const root = document.documentElement;
const phone = window.matchMedia("(max-width: 640px)");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)");

function currentIndex(bar: Element | null) {
  const link = bar?.querySelector<HTMLElement>(':scope > a[aria-current]:not([aria-current="false"])');
  const nav = link?.dataset.nav;
  if (nav) return PAGES.findIndex((page) => page.nav === nav);
  const onHome = !location.hostname.startsWith("cards.") && /^\/(home(\.html)?)?$/.test(location.pathname);
  return onHome ? 0 : -1;
}

function along(e: KeyboardEvent, row: string) {
  const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!delta) return;
  const nav = (e.currentTarget as HTMLElement).closest("nav") as HTMLElement;
  const buttons = Array.from(nav.querySelectorAll<HTMLElement>(row));
  e.preventDefault();
  buttons[(buttons.indexOf(e.currentTarget as HTMLElement) + delta + buttons.length) % buttons.length].focus();
}

function build() {
  const bar = document.querySelector("body.unified-navbar .topbar-links");
  if (!bar) return null;
  const current = currentIndex(bar);

  const style = document.createElement("style");
  style.textContent = styles;
  document.head.append(style);

  const mount = document.createElement("div");
  mount.className = "arc-dock-mount";
  const tile = (page: Page, i: number) =>
    `<a class="arc-tile" href="${page.href}" data-tab="${page.id}"${page.nav ? ` data-nav="${page.nav}"` : ""} aria-label="${page.label}"${i === current ? ' aria-current="page"' : ""}>` +
    `<span class="arc-drop" aria-hidden="true"></span><span class="arc-light" aria-hidden="true"><i></i><b class="arc-dent"></b></span><span class="arc-sunk" aria-hidden="true"></span>` +
    iconSVG(page.icon, i === current) +
    `</a>`;
  const tools = TOOLS.map(
    ({ at }, i) =>
      `<button type="button" class="arc-tool" data-tool="${ACTIONS[i].id}" aria-label="${ACTIONS[i].label}" style="clip-path:${third(at).replace(/"/g, "'")}" disabled></button>` +
      `<span data-rider="" aria-hidden="true">${iconSVG(ACTIONS[i].icon)}</span>`,
  ).join("");
  mount.innerHTML =
    `<div class="arc"><nav class="arc-dock" aria-label="${bar.getAttribute("aria-label") || "Main sections"}">` +
    surfaceSVG() +
    `<div class="arc-side">${PAGES.slice(0, 2).map((p, i) => tile(p, i)).join("")}</div>` +
    `<button type="button" class="arc-plus" aria-expanded="false" aria-controls="arcDockTools" aria-label="Quick actions: search, explore, pay bill">` +
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5.4V18.6M5.4 12H18.6" /></svg></button>` +
    `<fieldset id="arcDockTools" class="arc-tools" aria-label="Quick actions" aria-hidden="true" inert>${tools}</fieldset>` +
    `<div class="arc-side">${PAGES.slice(2).map((p, i) => tile(p, i + 2)).join("")}</div>` +
    `</nav></div>`;
  document.body.append(mount);

  const dock = mount.querySelector<HTMLElement>(".arc-dock")!;
  const plus = mount.querySelector<HTMLButtonElement>(".arc-plus")!;
  const group = mount.querySelector<HTMLFieldSetElement>(".arc-tools")!;
  const tabs = Array.from(dock.querySelectorAll<HTMLAnchorElement>("[data-tab]"));
  const toolButtons = Array.from(group.querySelectorAll<HTMLButtonElement>("[data-tool]"));
  const works = machine(dock, false);
  let reduced = calm.matches;
  let open = false;
  let pressed: number | null = null;
  works.choose(current, true);
  works.open(false, reduced);

  const setOpen = (to: boolean) => {
    if (to === open) return;
    open = to;
    plus.setAttribute("aria-expanded", String(open));
    plus.setAttribute("aria-label", open ? "Close quick actions" : "Quick actions: search, explore, pay bill");
    group.setAttribute("aria-hidden", String(!open));
    group.inert = !open;
    toolButtons.forEach((button) => (button.disabled = !open));
    works.open(open, reduced);
  };
  const close = () => {
    if (group.contains(document.activeElement)) plus.focus({ preventScroll: true });
    works.point(-1);
    works.press(false);
    setOpen(false);
  };

  // Escape, a press outside or focus leaving the dock closes the fan.
  addEventListener("keydown", (e) => {
    if (open && e.key === "Escape") { e.preventDefault(); close(); }
  });
  addEventListener("pointerdown", (e) => {
    if (open && !dock.contains(e.target as Node)) close();
  }, true);
  addEventListener("focusin", (e) => {
    if (open && !dock.contains(e.target as Node)) close();
  });
  calm.addEventListener("change", () => {
    reduced = calm.matches;
    works.open(open, reduced);
  });

  dock.addEventListener("keydown", () => (pressed = null), true);
  dock.addEventListener("pointermove", (e) => {
    if (hoverCapable.matches && e.pointerType === "mouse") works.look({ x: e.clientX, y: e.clientY });
  });
  dock.addEventListener("pointerleave", () => works.look(null));

  tabs.forEach((tab, index) => {
    const release = () => works.hold(index);
    tab.addEventListener("pointerdown", (e) => works.hold(index, { x: e.clientX, y: e.clientY }));
    tab.addEventListener("pointerup", release);
    tab.addEventListener("pointerleave", release);
    tab.addEventListener("pointercancel", release);
    tab.addEventListener("keydown", (e) => along(e, "[data-tab]"));
    tab.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (open) close();
      tabs.forEach((other) => (other === tab ? other.setAttribute("aria-current", "page") : other.removeAttribute("aria-current")));
      works.choose(index, reduced);
      if (e.detail && !reduced) works.touch(index);
    });
  });

  plus.addEventListener("click", () => (open ? close() : setOpen(true)));

  const run = (id: string) => {
    if (id === "search") document.querySelector<HTMLElement>(".site-search-btn")?.click();
    else if (id === "explore") document.querySelector<HTMLElement>(".nav-tools-toggle")?.click();
    else if (id === "pay") location.href = SITE + "/pay-credit-card-bill";
  };
  toolButtons.forEach((button, i) => {
    button.addEventListener("pointerenter", (e) => {
      if (hoverCapable.matches && e.pointerType === "mouse") works.point(i);
    });
    button.addEventListener("pointerleave", () => {
      works.point(-1);
      works.press(false);
    });
    button.addEventListener("pointerdown", (e) => {
      const tool = works.toolAt({ x: e.clientX, y: e.clientY }, i) ?? i;
      pressed = tool;
      works.point(tool);
      works.press(true);
    });
    button.addEventListener("pointercancel", () => {
      pressed = null;
      works.point(-1);
      works.press(false);
    });
    // Focus from the keyboard lands the tools at once. A press leaves the sweep alone.
    button.addEventListener("focus", () => {
      if (pressed === null) works.point(i, true);
    });
    button.addEventListener("blur", () => works.point(-1));
    button.addEventListener("click", (e) => {
      const tool = pressed ?? i;
      pressed = null;
      close();
      // The Explore sheet is a light-dismiss popover: open it after this click has finished.
      e.stopPropagation();
      setTimeout(() => run(ACTIONS[tool].id), 0);
    });
    button.addEventListener("keydown", (e) => along(e, "[data-tool]"));
  });

  // The Updates count badge (site-search.js) is painted on the original link: mirror it here.
  const source = bar.querySelector<HTMLElement>(':scope > a[data-nav="updates"]');
  const target = tabs.find((tab) => tab.dataset.tab === "updates");
  if (source && target) {
    const sync = () => {
      if (source.dataset.badge) target.dataset.badge = source.dataset.badge;
      else delete target.dataset.badge;
    };
    new MutationObserver(sync).observe(source, { attributes: true, attributeFilter: ["data-badge"] });
    sync();
  }
  return mount;
}

let mounted: HTMLElement | null = null;
function start() {
  if (mounted || !phone.matches) return;
  try {
    mounted = build();
    if (mounted) root.classList.add("arc-dock-on");
    else root.classList.add("arc-dock-off");
  } catch (error) {
    root.classList.add("arc-dock-off");
    mounted?.remove();
    console.error(error);
  }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
phone.addEventListener("change", start);

// Keep TABS referenced so the geometry stays in step with four pages.
if (TABS.length !== PAGES.length || TOOLS.length !== ACTIONS.length) root.classList.add("arc-dock-off");
