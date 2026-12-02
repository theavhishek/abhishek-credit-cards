// Markup for one card offer banner, shared by the offers band (scripts/offers/build.mjs) and the
// {{offers}} marker in /updates articles (scripts/updates/build.mjs).
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function art(card) {
  const alt = esc(`${card.name} credit card`);
  if (card.art === "logo") {
    return `<span class="ofs-art ofs-art--logo" aria-hidden="true"><span><img src="${card.src}" alt="" width="56" height="56" loading="lazy" decoding="async"></span></span>`;
  }
  const cls = card.art === "wide" ? "ofs-art ofs-art--wide" : "ofs-art";
  return `<span class="${cls}"><img src="${card.src}" alt="${alt}" width="${card.width}" height="${card.height}" loading="lazy" decoding="async"></span>`;
}

// Facts and headlines are trusted repo data and may hold <b> for figures.
export const banner = (card, pad) => `${pad}<li>
${pad}  <a class="ofs" style="--ofs-a:${card.colors[0]};--ofs-b:${card.colors[1]}" href="${esc(card.url)}" target="_blank" rel="sponsored noopener noreferrer">
${pad}    ${art(card)}
${pad}    <span class="ofs-copy">
${pad}      <span class="ofs-pill"><b>${esc(card.name)}</b><i></i><span>${esc(card.bank)}</span></span>
${pad}      <strong class="ofs-h">${card.headline}</strong>
${pad}      <span class="ofs-facts">${card.facts.map((f) => `<span>${f}</span>`).join("")}</span>
${pad}    </span>
${pad}    <span class="sr-only"> (opens in a new tab)</span>
${pad}  </a>
${pad}</li>`;
