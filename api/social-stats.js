// Follower counts for avhishek.in/links, read from each platform's public page.
// Vercel runs this file as a serverless function at /api/social-stats.
//
// No API keys: it reads the same public pages anyone can open. A platform that
// blocks the request (or changes its page) is left out, and the page keeps the
// number baked into links.html. Vercel's CDN caches the answer for 6 hours.
//
// X (Twitter) is not here: its public profile page has no count without a paid
// API. Instagram is best effort: it often refuses server requests.
"use strict";

const UA = "Mozilla/5.0 (compatible; avhishek.in follower counts; +https://avhishek.in/links)";
const SOURCES = {
  telegram: "https://t.me/avhishekin",
  whatsapp: "https://whatsapp.com/channel/0029VbDBLDNL7UVPt9IYC914",
  youtube: "https://www.youtube.com/@avhishekin/about",
  instagram: "https://www.instagram.com/avhishek.in/",
  desidime: "https://www.desidime.com/profile/the.avhishek",
};

// "1,234" -> 1234, "1.2K" -> 1200, "3.4M" -> 3400000
function toNumber(text) {
  if (!text) return null;
  const m = String(text).replace(/\s/g, "").match(/^([\d.,]+)([KkMm])?$/);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  if (m[2]) n *= /k/i.test(m[2]) ? 1e3 : 1e6;
  return Math.round(n);
}

const PARSERS = {
  telegram: (html) => {
    const m = html.match(/tgme_page_extra">\s*([\d\s,.KkMm]+?)\s+(?:subscribers|members)/);
    return m && { subscribers: toNumber(m[1]) };
  },
  whatsapp: (html) => {
    const m = html.match(/Channel\s*(?:&#x2022;|•)\s*([\d.,KkMm]+)\s+followers/);
    return m && { followers: toNumber(m[1]) };
  },
  youtube: (html) => {
    const subs = html.match(/"subscriberCountText":"([\d.,KkMm]+) subscribers?"/);
    const views = html.match(/"viewCountText":"([\d.,]+) views?"/);
    const videos = html.match(/"videoCountText":"([\d.,]+) videos?"/);
    if (!subs && !views) return null;
    return {
      subscribers: subs ? toNumber(subs[1]) : null,
      views: views ? toNumber(views[1]) : null,
      videos: videos ? toNumber(videos[1]) : null,
    };
  },
  instagram: (html) => {
    const m = html.match(/content="([\d.,KkMm]+) Followers,/);
    return m && { followers: toNumber(m[1]) };
  },
  desidime: (html) => {
    const m = html.match(/>\s*([\d,]+)\s*<\/span>\s*<div[^>]*>\s*Karma\s*</);
    return m && { karma: toNumber(m[1]) };
  },
};

async function read(name, fetchImpl = fetch) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetchImpl(SOURCES[name], {
      headers: { "user-agent": UA, "accept-language": "en" },
      redirect: "follow",
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const out = PARSERS[name](await res.text());
    if (!out || Object.values(out).every((v) => v == null)) return null;
    return out;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function collect(fetchImpl) {
  const names = Object.keys(SOURCES);
  const results = await Promise.all(names.map((n) => read(n, fetchImpl)));
  const stats = {};
  names.forEach((n, i) => { if (results[i]) stats[n] = results[i]; });
  return stats;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const stats = await collect();
  const anything = Object.keys(stats).length > 0;
  // Cache good answers for 6 hours; an empty one only briefly, so it retries soon.
  res.setHeader("Cache-Control", anything
    ? "public, max-age=0, s-maxage=21600, stale-while-revalidate=86400"
    : "public, max-age=0, s-maxage=300");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  return res.status(200).send(JSON.stringify({ updated: new Date().toISOString(), stats }));
};

module.exports.collect = collect;
module.exports.PARSERS = PARSERS;
module.exports.toNumber = toNumber;
