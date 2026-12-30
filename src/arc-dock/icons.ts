// Icons for the site's arc dock. Adapted from beUI Arc Dock (MIT, github.com/starc007/ui-components):
// the drawing and puppet code is beUI's; Home, Updates, Search and Pay bill are new drawings in the same style,
// and the React <Icon> is a plain SVG string here.
import { clamp, mix, round as n } from "./math";
/**
 * `shape` is an outline that fills with ink from the bottom when the icon is chosen.
 * `line` and `mark` lie on it, and turn to paper where the ink has reached. `bare` is
 * always ink. `c` counts the times it has been touched (a spring, so between whole
 * numbers the icon is at work). `x`, `y` say where the cursor is from its middle, and
 * `near` how close, 0 to 1.
 */
type Drawing = {
  shape: string;
  move?: number;
  line?: string;
  mark?: string;
  bare?: [d: string, alpha: number][];
};

const part = (c: number) => c - Math.floor(c);
const there = (c: number) => Math.abs(Math.sin(Math.PI * c)); // and back
type Look = { x: number; y: number; near: number };
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const disc = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;

const ICONS = {
  // The door lifts open and shuts again.
  home: (c: number): Drawing => {
    const y = mix(15.4, 12.6, there(c));
    return {
      shape: "M3.6 10.4L11 4.1Q12 3.3 13 4.1L20.4 10.4Q21 10.9 21 11.7V18.6A2.4 2.4 0 0 1 18.6 21H5.4A2.4 2.4 0 0 1 3 18.6V11.7Q3 10.9 3.6 10.4Z",
      line: `M9.8 21V${n(y + 1.2)}Q9.8 ${n(y)} 11 ${n(y)}H13Q14.2 ${n(y)} 14.2 ${n(y + 1.2)}V21`,
    };
  },
  // The cards behind lean towards the cursor. Touched, each moves one place back and a new one comes up.
  reviews: (c: number, { x, near }: Look): Drawing => {
    const slots = [
      [11.6, 6.4],
      [7, 6.2],
      [3.4, 3.4],
      [1.6, 0.6],
    ];
    const t = part(c);
    const lean = near * Math.max(-1, Math.min(1, x / 10));
    return {
      shape: box(3, 10.6, 18, 10.4, 3.2),
      bare: [0, 1, 2].map((i) => {
        const half = mix(slots[i][1], slots[i + 1][1], t);
        return [
          `M${n(12 - half + lean * 2.3 * (i + t))} ${n(mix(slots[i][0], slots[i + 1][0], t))}h${n(2 * half)}`,
          i === 2 ? 1 - t : 1,
        ];
      }),
    };
  },  // The bell swings, and the clapper swings the other way.
  updates: (c: number): Drawing => {
    const t = part(c);
    const swing = Math.sin(2 * Math.PI * t) * (1 - t) * 1.8;
    return {
      shape: "M12 3.2A6 6 0 0 0 6 9.2C6 14.2 4.4 16.2 3.6 17Q3.1 17.8 4 17.8H20Q20.9 17.8 20.4 17C19.6 16.2 18 14.2 18 9.2A6 6 0 0 0 12 3.2Z",
      move: swing,
      bare: [[`M${n(10.2 - swing * 0.6)} 20.6Q${n(12 - swing * 0.6)} 21.9 ${n(13.8 - swing * 0.6)} 20.6`, 1]],
    };
  },
  // The dots lift under the cursor. Touched, someone is typing.
  support: (c: number, { x, near }: Look): Drawing => ({
    shape:
      "M8 3.4H16A5.2 5.2 0 0 1 21.2 8.6V12.6A5.2 5.2 0 0 1 16 17.8H12.6L8.5 21.1Q7.2 22 7.2 20.4V17.7A5.2 5.2 0 0 1 2.8 12.6V8.6A5.2 5.2 0 0 1 8 3.4Z",
    mark: [0, 1, 2]
      .map((i) => {
        const up =
          2.2 * near ** 2 * Math.exp(-(((x - 4 * (i - 1)) / 3.6) ** 2)) +
          3 * Math.sin(Math.PI * clamp((part(c) - 0.18 * i) / 0.64));
        return disc(8 + 4 * i, 10.6 - Math.min(3.2, up), 0.85);
      })
      .join(""),
  }),  // The lens leans in and back.
  search: (c: number): Drawing => {
    const r = 6.6 + 0.9 * there(c);
    return {
      shape: disc(10.6, 10.6, r),
      bare: [[`M${n(10.6 + r * 0.72)} ${n(10.6 + r * 0.72)}L20.6 20.6`, 1]],
    };
  },
  // The needle points at the cursor (`c` follows it, see `aim`), and spins right round when touched.
  explore: (c: number): Drawing => {
    const a = Math.PI / 4 + Math.PI * c;
    const at = (r: number, b: number) => `${n(12 + r * Math.sin(a + b))} ${n(12 - r * Math.cos(a + b))}`;
    return {
      shape: disc(12, 12, 9.4),
      mark: `M${at(5.1, 0)}L${at(1.7, Math.PI / 2)}L${at(5.1, Math.PI)}L${at(1.7, -Math.PI / 2)}Z`,
    };
  },  // The card slides out a little and back.
  pay: (c: number): Drawing => ({
    shape: box(2.6, 5.4, 18.8, 13.2, 3),
    line: "M2.6 10H21.4",
    mark: box(5.8, 13.6, 4.4, 2, 1),
    move: 1.4 * there(c),
  }),
};
export type IconId = keyof typeof ICONS;
const AWAY: Look = { x: 0, y: 0, near: 0 };

/** The ink's front goes from under the icon to clear of its top. */
const front = (fill: number) => n(mix(25, -13, fill));
let uid = 0;

/** The icon as SVG markup, as beUI's <Icon> renders it. */
export function iconSVG(id: IconId, selected = false) {
  const position = `translate(0 ${front(selected ? 1 : 0)})`;
  const d: Drawing = ICONS[id](0, AWAY);
  const k = `arcdock${++uid}`;
  const ink = `url(#${k}-ink)`;
  const bareInk = (stroke: string) =>
    (d.bare ?? []).map(([line], i) => `<path data-p="bare${i}" d="${line}"${stroke} />`).join("");
  return `<svg data-icon="${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
<clipPath id="${k}-in"><path data-p="shape" d="${d.shape}" /></clipPath>
<linearGradient id="${k}-ink" data-p="front" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="15" gradientTransform="${position}"><stop style="stop-color:var(--arc-lit)" /><stop offset="1" style="stop-color:var(--arc-ink-on)" /></linearGradient>
<linearGradient id="${k}-soft" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0" /><stop offset=".16" stop-color="#fff" /></linearGradient>
<mask id="${k}-up" maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28"><rect data-p="front" x="-2" width="28" height="44" stroke="none" fill="url(#${k}-soft)" transform="${position}" /></mask>
${bareInk("")}
<g data-p="move"><path data-p="line" d="${d.line ?? ""}" clip-path="url(#${k}-in)" /><path data-p="mark" d="${d.mark ?? ""}" fill="currentColor" stroke-width="1" /><path data-p="shape" d="${d.shape}" stroke-width="4" stroke-linejoin="miter" clip-path="url(#${k}-in)" /></g>
<g mask="url(#${k}-up)">${bareInk(` stroke="${ink}"`)}<g data-p="move"><path data-p="shape" d="${d.shape}" fill="${ink}" stroke="none" /><g stroke="var(--arc-paper)" clip-path="url(#${k}-in)"><path data-p="line" d="${d.line ?? ""}" /><path data-p="mark" d="${d.mark ?? ""}" fill="var(--arc-paper)" stroke-width="1" /></g></g></g>
</svg>`;
}

/** Moves one icon's parts without React. */
export function puppet(svg: SVGSVGElement) {
  const draw: (c: number, look: Look) => Drawing = ICONS[svg.dataset.icon as IconId];
  const all = (name: string) => [...svg.querySelectorAll<SVGElement>(`[data-p="${name}"]`)];
  const [shape, line, mark, move] = ["shape", "line", "mark", "move"].map(all);
  const bare = [0, 1, 2].map((i) => all(`bare${i}`));
  const [grad, up] = all("front");
  let was = "";
  let at = "";
  return (fill: number, c: number, look: Look) => {
    const to = `translate(0 ${front(fill)})`;
    if (to !== at) {
      at = to;
      grad.setAttribute("gradientTransform", to);
      up.setAttribute("transform", to);
    }
    const now = `${c.toFixed(3)} ${look.near ? `${look.x.toFixed(2)} ${look.y.toFixed(2)} ${look.near.toFixed(3)}` : ""}`;
    if (now === was) return;
    was = now;
    const d = draw(c, look);
    const set = (els: SVGElement[], name: string, to: string) => {
      for (const el of els) el.setAttribute(name, to);
    };
    set(shape, "d", d.shape);
    set(line, "d", d.line ?? "");
    set(mark, "d", d.mark ?? "");
    set(move, "transform", `translate(${n(d.move ?? 0)} 0)`);
    d.bare?.forEach(([path, alpha], i) => {
      set(bare[i], "d", path);
      set(bare[i], "opacity", String(n(alpha)));
    });
  };
}
