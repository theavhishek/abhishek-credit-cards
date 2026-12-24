// The navbar links on desktop: plain links with a gliding pill. Phones hide this and keep the original links as the bottom tab bar (arc-tabs/tabs-theme.css).
function mountNav(group) {
  if (group.dataset.arcMounting) return;
  const links = Array.from(group.querySelectorAll(":scope > a[href]"));
  if (links.length < 2) return;
  group.dataset.arcMounting = "true"; // tells arc-tabs-app.js this group is taken
  const mount = document.createElement("div");
  mount.className = "arc-tabs arc-tabs--nav";
  const list = document.createElement("div");
  list.className = "arc-nav-list";
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", group.getAttribute("aria-label") || "");
  const pill = document.createElement("span");
  pill.className = "arc-nav-pill";
  pill.setAttribute("aria-hidden", "true");
  const isCurrent = link => (link.getAttribute("aria-current") || "false") !== "false";
  const tabs = links.map(link => {
    const tab = document.createElement("a");
    tab.className = "arc-nav-tab";
    tab.href = link.href;
    tab.dataset.nav = link.dataset.nav || "";
    if (isCurrent(link)) tab.setAttribute("aria-current", link.getAttribute("aria-current"));
    const label = document.createElement("span");
    label.textContent = link.textContent.trim();
    tab.append(label);
    return tab;
  });
  const select = tab => {
    tabs.forEach(other => other.toggleAttribute("data-active", other === tab));
    if (!tab) { pill.hidden = true; return; }
    // From nowhere (a page outside the three), the pill appears in place instead of flying in.
    const fresh = pill.hidden || !pill.style.width;
    pill.hidden = false;
    if (fresh) pill.style.transition = "none";
    pill.style.width = tab.offsetWidth + "px";
    pill.style.transform = "translateX(" + tab.offsetLeft + "px)";
    if (fresh) { void pill.offsetWidth; pill.style.transition = ""; }
  };
  const current = () => tabs[links.findIndex(isCurrent)];
  tabs.forEach(tab => tab.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    select(tab);
  }));
  list.append(pill, ...tabs);
  mount.append(list);
  group.before(mount);
  group.dataset.arcMounted = "true";
  select(current());
  // Label widths change when the web font arrives and at the breakpoints; Back can restore a page after a click.
  new ResizeObserver(() => select(tabs.find(tab => tab.hasAttribute("data-active")))).observe(list);
  addEventListener("pageshow", event => { if (event.persisted) select(current()); });
}

export function mountNavTabs() {
  document.querySelectorAll('[data-arc-tabs="nav"]').forEach(mountNav);
}
