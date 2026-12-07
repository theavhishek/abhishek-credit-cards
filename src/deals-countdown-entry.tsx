import { createRoot, type Root } from "react-dom/client";
import { Countdown, type CountdownUnit } from "./arc/countdown/countdown";

const day = 86_400_000;
const shortUnits: CountdownUnit[] = ["hours", "minutes", "seconds"];

export function mountCountdowns(board: HTMLElement, refresh: () => void) {
  const roots: Root[] = [];

  for (const timer of board.querySelectorAll<HTMLElement>("[data-dl-timer]")) {
    const fallback = timer.querySelector(".dl-timer-clock");
    const label = timer.querySelector(".dl-timer-label")?.textContent;
    const target = Number(timer.dataset.dlTimer);
    if (!fallback || !label || !Number.isFinite(target)) continue;

    const host = document.createElement("div");
    host.className = "dl-arc-clock";
    fallback.replaceWith(host);

    const root = createRoot(host);
    roots.push(root);
    const upcoming = timer.closest(".dl-drop")?.getAttribute("data-status") === "upcoming";
    root.render(
      <Countdown
        target={target}
        units={target - Date.now() < day ? shortUnits : undefined}
        label={label}
        completeLabel={upcoming ? "Live now" : "Ended"}
        onComplete={() => { setTimeout(refresh, 0); }}
      />,
    );
  }

  return () => {
    for (const root of roots) root.unmount();
  };
}
