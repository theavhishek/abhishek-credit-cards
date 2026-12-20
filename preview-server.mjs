import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
// `pnpm preview:updates` sets PREVIEW_ROOT=.preview: files built there (with
// sample fixtures) win over the repo copies.
const PREVIEW_ROOT = process.env.PREVIEW_ROOT ? path.resolve(__dirname, process.env.PREVIEW_ROOT) : null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

// Vercel functions in api/ (CommonJS). Locally, RESEND_API_KEY may be unset:
// the signup endpoint then answers "Signups open soon".
const require = createRequire(import.meta.url);
function runApi(name, req, res) {
  const file = path.join(__dirname, "api", `${name}.js`);
  if (!/^[a-z-]+$/.test(name) || !fs.existsSync(file)) return false;
  let raw = "";
  req.on("data", (chunk) => { raw += chunk; if (raw.length > 1e5) req.destroy(); });
  req.on("end", async () => {
    req.body = raw;
    try {
      await require(file)(req, res);
    } catch (err) {
      console.error(err);
      res.statusCode = 500;
      res.end();
    }
  });
  return true;
}

const server = http.createServer((req, res) => {
  const apiMatch = req.url.match(/^\/api\/([^/?#]+)/);
  if (apiMatch && runApi(apiMatch[1], req, res)) return;
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  let pathname = decodeURIComponent(urlObj.pathname);

  // Clean URLs & rewrites simulation
  if (pathname === "/" || pathname === "") {
    const host = (req.headers.host || "").toLowerCase();
    if (host.includes("cards.")) {
      pathname = "/portfolio.html";
    } else {
      pathname = "/portfolio.html"; // Default to portfolio in local dev
    }
  } else if (pathname === "/portfolio") {
    pathname = "/portfolio.html";
  } else if (pathname === "/card-reviews") {
    pathname = "/card-reviews.html";
  } else if (pathname === "/bank-accounts") {
    pathname = "/bank-accounts.html";
  } else if (pathname === "/bank-support" || pathname === "/support") {
    pathname = "/support.html";
  } else if (pathname === "/updates") {
    pathname = "/updates.html";
  } else if (pathname === "/recap") {
    pathname = "/recap.html";
  } else if (pathname === "/tools") {
    pathname = "/tools.html";
  } else if (pathname === "/disclaimer") {
    pathname = "/disclaimer.html";
  } else if (pathname === "/coming-soon") {
    // Retired page: production redirects it home (vercel.json).
    res.writeHead(308, { Location: "/" });
    return res.end();
  }

  let filePath = path.join(__dirname, pathname);
  if (PREVIEW_ROOT) {
    const previewPath = path.join(PREVIEW_ROOT, pathname);
    const candidates = [previewPath, previewPath + ".html"];
    const hit = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
    if (hit) filePath = hit;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    const htmlFallback = filePath + ".html";
    if (fs.existsSync(htmlFallback)) {
      filePath = htmlFallback;
    } else {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end("<h1>404 Not Found</h1>");
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  res.writeHead(200, { "Content-Type": contentType });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Local dev server running on http://localhost:${PORT}`);
});
