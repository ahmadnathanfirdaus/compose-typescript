import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { sendResponse, toRequest } from "./server/node-http.mjs";
import { serverDirOf } from "./write-site.js";

/** Makes `vite preview` behave like the real host: pages per request where there are any, and 404.html for unknown addresses. */
export const servePreviewPages = (server) => {
  const { root, base, build } = server.config;
  const outDir = resolve(root, build.outDir);
  const handlerFile = join(serverDirOf(server.config), "handler.mjs");

  server.middlewares.use(async (req, res, next) => {
    const page404 = join(outDir, "404.html");
    let path;
    try {
      path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    } catch {
      return next();
    }
    if (path.startsWith(base)) path = path.slice(base.length);
    const file = join(outDir, path);
    const isPage = existsSync(join(file, "index.html"));
    if (isPage || (existsSync(file) && statSync(file).isFile())) {
      // Vite only finds the page of a folder with a slash at the end, and answers with the home page otherwise.
      if (isPage && !req.url.split("?")[0].endsWith("/")) req.url = req.url.replace(/^[^?]*/, "$&/");
      return next();
    }
    if (existsSync(handlerFile)) {
      try {
        const { handler } = await import(`${pathToFileURL(handlerFile).href}?t=${statSync(handlerFile).mtimeMs}`);
        const { request, abort } = toRequest(req);
        return await sendResponse(await handler(request), res, abort);
      } catch (error) {
        return next(error);
      }
    }
    if (!existsSync(page404)) return next();
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/html");
    res.end(readFileSync(page404));
  });
};
