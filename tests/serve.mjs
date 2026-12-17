import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const root = process.cwd();
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

// Send the same response headers as production, so the e2e suite runs under
// the real Content-Security-Policy. Vercel sources are path-to-regexp; the
// ones in vercel.json are plain regex groups, so they are matched anchored.
// Every matching block applies, in order, and a later block wins a repeated key.
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
const headerRules = (vercel.headers || []).map(({ source, headers }) => ({
  pattern: new RegExp(`^${source}$`),
  headers,
}));
const headersFor = (pathname) => {
  const out = {};
  for (const { pattern, headers } of headerRules) {
    if (!pattern.test(pathname)) continue;
    for (const { key, value } of headers) out[key.toLowerCase()] = value;
  }
  return out;
};

const fileFor = (pathname) => {
  const decoded = decodeURIComponent(pathname.split("?")[0]);
  const rel = decoded.replace(/^\/+/, "");
  const candidates = [];
  if (rel === "") candidates.push("index.html");
  else {
    candidates.push(rel);
    if (!extname(rel)) {
      candidates.push(`${rel}.html`);
      candidates.push(join(rel, "index.html"));
    }
  }
  for (const candidate of candidates) {
    const full = normalize(join(root, candidate));
    if (!full.startsWith(root + sep) && full !== root) continue;
    if (existsSync(full) && statSync(full).isFile()) return full;
  }
  return null;
};

createServer((req, res) => {
  const pathname = decodeURIComponent((req.url || "/").split("?")[0]);
  const headers = headersFor(pathname);
  const file = fileFor(req.url || "/");
  if (!file) {
    res.writeHead(404, { ...headers, "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
    return;
  }
  res.writeHead(200, { ...headers, "content-type": types[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log(`site http://127.0.0.1:${port}`);
});
