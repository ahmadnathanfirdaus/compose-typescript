import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isPageFile } from "./page-exports.js";
import { sendResponse, toRequest } from "./server/node-http.mjs";

/** Names composables and where they were, for errors on the server. */
const ERROR_REPORTS = fileURLToPath(new URL("../src/runtime/error-report.ts", import.meta.url));

/** In dev, load() runs on the server through this address, just like it does at build time. */
const ENDPOINT = "/__compose-typescript/data";

/** Loading the app on the server costs time, so apps without such pages are told apart by their text. */
const mayRenderOnServer = async (root, entry) => {
  const names = await readdir(join(root, "src"), { recursive: true }).catch(() => []);
  const files = names.map((name) => join(root, "src", name).replaceAll("\\", "/")).filter(isPageFile);
  const texts = await Promise.all([join(root, entry), ...files].map((file) => readFile(file, "utf8").catch(() => "")));
  return texts.some((text) => /\brendering\b[^\n]*["']server["']/.test(text));
};

/** For a page of which nothing came about: the error overlay, which Vite adds to it, has to show why. */
const EMPTY_PAGE = '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>Error</title></head><body>' +
  '<script id="compose-typescript-data" type="application/json">{"status":500}</script></body></html>';

export const serveDevPages = (server, entry, addFailure) => {
  const { root, base } = server.config;

  /** `page` is the address people see, also when only its data is asked for. */
  const answer = async (req, res, url, page, during) => {
    const { default: app } = await server.ssrLoadModule(entry);
    const { onErrorReport } = await server.ssrLoadModule(ERROR_REPORTS);
    const reports = new Map();
    const stop = onErrorReport((report) => void reports.set(report.error, report));
    const failing = [];
    const onError = (error) => void failing.push(addFailure(error, page, during, reports.get(error)));
    try {
      const template = await server.transformIndexHtml(url, await readFile(join(root, "index.html"), "utf8"));
      const { request, abort } = toRequest(req, { url });
      let response = await app.handle(request, { template, pages: {}, texts: {}, lazy: {} }, onError);
      // The page asks for the reason as soon as it has the answer.
      await Promise.all(failing);
      if (during === "page" && response.status === 500 && response.headers.get("content-type")?.startsWith("text/plain")) {
        response = new Response(await server.transformIndexHtml(url, EMPTY_PAGE), { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
      await sendResponse(response, res, abort);
    } finally {
      stop();
    }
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
        await answer(req, res, `${base}${page.pathname.slice(1).replace(/\/$/, "")}/data.json${page.search}`.replace(/^\/\/+/, "/"), page.pathname + page.search, "load");
      } else if (req.method === "GET" && req.headers.accept?.includes("text/html") && (await isServerPage(url.pathname))) {
        await answer(req, res, req.url, url.pathname + url.search, "page");
      } else next();
    } catch (error) {
      next(error);
    }
  });
};
