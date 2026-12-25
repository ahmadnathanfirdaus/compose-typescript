import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { isPageFile } from "./page-exports.js";
import { sendResponse, toRequest } from "./server/node-http.mjs";

/** In dev, load() runs on the server through this address, just like it does at build time. */
const ENDPOINT = "/__compose-typescript/data";

/** Loading the app on the server costs time, so apps without such pages are told apart by their text. */
const mayRenderOnServer = async (root, entry) => {
  const names = await readdir(join(root, "src"), { recursive: true }).catch(() => []);
  const files = names.map((name) => join(root, "src", name).replaceAll("\\", "/")).filter(isPageFile);
  const texts = await Promise.all([join(root, entry), ...files].map((file) => readFile(file, "utf8").catch(() => "")));
  return texts.some((text) => /\brendering\b[^\n]*["']server["']/.test(text));
};

export const serveDevPages = (server, entry) => {
  const { root, base, logger } = server.config;

  const answer = async (req, res, url, what) => {
    const { default: app } = await server.ssrLoadModule(entry);
    const onError = (error) => {
      if (error instanceof Error) server.ssrFixStacktrace(error);
      logger.error(`${what} failed: ${error?.stack ?? error}`);
    };
    const template = await server.transformIndexHtml(url, await readFile(join(root, "index.html"), "utf8"));
    const { request, abort } = toRequest(req, { url });
    await sendResponse(await app.handle(request, { template, pages: {}, lazy: {} }, onError), res, abort);
  };

  const isServerPage = async (pathname) => {
    if (!(await mayRenderOnServer(root, entry))) return false;
    const { default: app } = await server.ssrLoadModule(entry);
    const route = (await app.listRoutes()).find((r) => r.pattern !== "/404" && new RegExp(r.addresses).test(pathname));
    return route?.rendering === "server";
  };

  server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    try {
      if (url.pathname.endsWith(ENDPOINT)) {
        const page = new URL(url.searchParams.get("path") ?? "/", "http://localhost");
        await answer(req, res, `${base}${page.pathname.slice(1).replace(/\/$/, "")}/data.json${page.search}`.replace(/^\/\/+/, "/"), "load()");
      } else if (req.method === "GET" && req.headers.accept?.includes("text/html") && (await isServerPage(url.pathname))) {
        await answer(req, res, req.url, `Page ${url.pathname}`);
      } else next();
    } catch (error) {
      next(error);
    }
  });
};
