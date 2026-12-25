/** A small server for the whole site: files of the browser build, and pages from handler.mjs. For Node and Bun. */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { assetsDir, base, publicDir } from "./files.mjs";
import { handler } from "./handler.mjs";
import { sendResponse, toRequest } from "./node-http.mjs";

const ROOT = resolve(fileURLToPath(new URL(publicDir, import.meta.url)));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".pdf": "application/pdf", ".wasm": "application/wasm",
};

const findFile = async (address) => {
  let path;
  try {
    path = decodeURIComponent(new URL(address, "http://localhost").pathname);
  } catch {
    return null;
  }
  if (!path.startsWith(base) || path.includes("\0")) return null;
  const file = resolve(join(ROOT, path.slice(base.length)));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return null;
  const info = await stat(file).catch(() => null);
  if (info?.isFile()) return { file, info };
  const index = join(file, "index.html");
  const indexInfo = info?.isDirectory() ? await stat(index).catch(() => null) : null;
  return indexInfo?.isFile() ? { file: index, info: indexInfo } : null;
};

const sendFile = ({ file, info }, req, res) => {
  const tag = `W/"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
  res.setHeader("Content-Type", TYPES[extname(file).toLowerCase()] ?? "application/octet-stream");
  res.setHeader("X-Content-Type-Options", "nosniff");
  // Vite puts a hash in these names, so another content means another name.
  const isFixed = file.startsWith(join(ROOT, assetsDir) + sep) && /-[\w-]{8}\.\w+$/.test(file);
  res.setHeader("Cache-Control", isFixed ? "public, max-age=31536000, immutable" : "public, no-cache");
  res.setHeader("ETag", tag);
  res.setHeader("Accept-Ranges", "bytes");
  if (req.headers["if-none-match"] === tag) {
    res.statusCode = 304;
    return res.end();
  }
  let [start, end] = [0, info.size - 1];
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
  if (range && (range[1] || range[2])) {
    if (range[1]) [start, end] = [Number(range[1]), range[2] ? Math.min(Number(range[2]), end) : end];
    else start = Math.max(0, info.size - Number(range[2]));
    if (start > end) {
      res.writeHead(416, { "Content-Range": `bytes */${info.size}` });
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${info.size}`);
  }
  res.setHeader("Content-Length", info.size ? end - start + 1 : 0);
  if (req.method === "HEAD" || !info.size) return res.end();
  createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
};

const server = createServer(async (req, res) => {
  try {
    const isReading = req.method === "GET" || req.method === "HEAD";
    const found = isReading && (await findFile(req.url));
    if (found) return sendFile(found, req, res);
    const { request, abort } = toRequest(req, { origin: process.env.ORIGIN });
    await sendResponse(await handler(request), res, abort);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.statusCode = error instanceof TypeError ? 400 : 500;
    res.end();
  }
});
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST, () => console.log(`Listening on port ${server.address().port}`));
