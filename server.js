// Local dev server: serves /public and the /api routes. Run: npm start
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

// tiny .env loader (no dependencies)
try {
  for (const line of fs.readFileSync(path.join(root, ".env"), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const { route } = await import("./lib/route.js");
const routes = Object.fromEntries(["analyze", "outfit", "stylist", "tryon", "hair3d", "photoreal"].map((n) => [`/api/${n}`, route(n)]));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".jpg": "image/jpeg" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (routes[url.pathname]) {
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 15e6) return req.destroy(); }
    req.body = body;
    return routes[url.pathname](req, res);
  }
  let file = path.join(root, "public", path.normalize(decodeURIComponent(url.pathname)));
  if (!file.startsWith(path.join(root, "public")) || !fs.existsSync(file)) { res.statusCode = 404; return res.end("Not found"); }
  if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("content-type", types[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log(`Cut Finder running on http://localhost:${process.env.PORT || 3000}`));
