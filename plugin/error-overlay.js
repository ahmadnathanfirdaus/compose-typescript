import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { helpFor } from "./error-help.js";
import { innermost, isFrameworkFile, lineOf, mapPlace, nodePlace, packageOf, readFrames, showPlace } from "./error-place.js";

/** The page loads this before the app, so that it hears about the first error. */
const CLIENT = "/@compose-typescript/dev-overlay";
const CLIENT_FILE = fileURLToPath(new URL("../src/dev/start.ts", import.meta.url)).replaceAll("\\", "/");
/** The browser asks here where an error comes from. */
const ENDPOINT = "/__compose-typescript/error";
const MAX_BODY = 1_000_000;
/** Pages whose failure is kept until a browser asks for it. */
const MAX_FAILURES = 50;

const TITLES = {
  compose: "Error while composing", effect: "Error in an effect", event: "Error in an event handler", load: "load() failed",
  page: "The server could not make this page", other: "Uncaught error",
};
/** What the browser says when the reason is only known on the server. See serverFailure() and createPayloadFetcher(). */
const FAILED_ON_SERVER = /^(The server could not load this page|Could not fetch the page data \(HTTP 5)/;
const NOT_AN_ERROR = 'Throw new Error("...") instead of a plain value: only an Error knows where it comes from.';

/** Composables of the framework that people never call. */
const INTERNAL = new Set(["RouterHost", "CompositionLocalProvider", "AppErrorBoundary", "PageContent", "Element"]);
/** Outermost first, from the page on when the error is in one. */
const readableNames = (composables) => {
  const names = [...composables].reverse();
  return names.slice(names.lastIndexOf("PageContent") + 1).filter((name) => !INTERNAL.has(name));
};

/** The text comes from a page, and a terminal obeys control characters. */
const printable = (text) => text.replace(/[^\P{Cc}\n\t]/gu, "");

const readJson = async (req) => {
  let body = "";
  for await (const chunk of req.setEncoding("utf8")) {
    body += chunk;
    if (body.length > MAX_BODY) throw new Error("The report of an error is too long.");
  }
  return JSON.parse(body);
};

/** Shows errors at run time on the page and in the terminal. Only in the dev server. */
export const createErrorOverlay = () => {
  let server;
  let root;
  /** Already in the terminal. An edit starts over. */
  const logged = new Set();
  /** By page address. The browser only learns that load() failed, not why. */
  const failures = new Map();

  /** Where a line of a module comes from, asked by the address the browser has for it. */
  const browserPlace = async ({ address, line, column }) => {
    if (!URL.canParse(address)) return null;
    const { pathname, search } = new URL(address);
    const { base } = server.config;
    const path = decodeURI(pathname.startsWith(base) ? `/${pathname.slice(base.length)}` : pathname);
    const module = await server.environments.client.moduleGraph.getModuleByUrl(path + search);
    if (!module?.file) return null;
    const place = { file: module.file, line, column };
    const { map, code } = module.transformResult ?? {};
    return map?.mappings ? mapPlace(map, code, place) : place;
  };

  /** Everything people need to know about an error, and the only thing the page gets. */
  const describe = async ({ name, message, stack, isError = true, cause = null, during, composables = [], handledBy = null }, findPlace) => {
    const places = [];
    for (const frame of readFrames(stack)) {
      const place = await findPlace(frame);
      if (place && !isFrameworkFile(place.file) && packageOf(place.file) !== "vite") places.push(place);
    }
    // The line in the app counts, also when a package it called is what failed.
    let place = null;
    for (const candidate of [...places.filter(({ file }) => !packageOf(file)), ...places]) if ((place ??= showPlace(candidate, root))) break;
    return {
      title: TITLES[during] ?? TITLES.other, name, message, cause, stack, handledBy, place, during,
      package: places.length ? packageOf(places[0].file) : null,
      composables: readableNames(composables),
      help: helpFor(message) ?? (isError ? null : NOT_AN_ERROR),
    };
  };

  const log = ({ title, name, message, handledBy, place, composables, help, stack }) => {
    const key = `${message}\n${place?.name}`;
    if (logged.has(key)) return;
    logged.add(key);
    server.config.logger.error(printable([
      `${title}${handledBy === "boundary" ? " (handled)" : ""}: ${name}: ${message}`,
      ...(place ? [`  at ${place.name}`, `  ${place.line} | ${lineOf(place)}`] : [stack].filter(Boolean)),
      ...(composables.length ? [`  in ${composables.join(" > ")}`] : []),
      ...(help ? [`  ${help}`] : []),
    ].join("\n")), { timestamp: true });
  };

  const answer = async (req, res) => {
    // Other websites cannot send this type without asking first, and the answer to that is no.
    if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) {
      res.statusCode = 400;
      return res.end();
    }
    const report = await readJson(req);
    const failure = FAILED_ON_SERVER.test(report.message) ? (failures.get(report.page) ?? [...failures.values()].at(-1)) : null;
    const details = failure ? { ...failure, handledBy: report.handledBy } : await describe(report, browserPlace);
    if (!failure) log(details);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(details));
  };

  return {
    /** Called for errors in load() and in pages made on the server. `report` is what the runtime knew about it. */
    async addFailure(thrown, page, during, report) {
      const error = innermost(thrown);
      const isError = error instanceof Error;
      if (isError) server.ssrFixStacktrace(error);
      const details = await describe({
        name: isError ? error.name : "Error", message: String(isError ? error.message : error), stack: isError ? error.stack : "", isError,
        cause: error?.cause ? String(error.cause.message ?? error.cause) : null, during: report?.during ?? during, composables: report?.composables,
      }, nodePlace);
      failures.delete(page);
      failures.set(page, details);
      if (failures.size > MAX_FAILURES) failures.delete(failures.keys().next().value);
      log(details);
    },

    plugin: {
      name: "compose-typescript:error-overlay",
      apply: "serve",
      resolveId: (id) => (id === CLIENT ? id : undefined),
      load: (id) => (id === CLIENT ? `import ${JSON.stringify(CLIENT_FILE)};` : undefined),
      configureServer(devServer) {
        server = devServer;
        root = realpathSync(server.config.root);
        // Every composable adds several lines to a stack, and Node keeps 10. The line in the app would often be missing.
        Error.stackTraceLimit = Math.max(Error.stackTraceLimit, 100);
        server.middlewares.use((req, res, next) => {
          if (!req.url?.split("?")[0].endsWith(ENDPOINT)) return next();
          answer(req, res).catch(next);
        });
      },
      transformIndexHtml() {
        if (server.config.server.hmr?.overlay === false) return []; // the switch that Vite has for its own
        return [{ tag: "script", attrs: { type: "module", src: `${server.config.base}${CLIENT.slice(1)}` }, injectTo: "head-prepend" }];
      },
      hotUpdate({ modules }) {
        logged.clear();
        // Code that only runs on the server does not reach the browser, which waits here for the repair of a load().
        if (this.environment.name === "client" || !modules.length || !failures.size) return;
        failures.clear();
        server.environments.client.hot.send({ type: "custom", event: "compose-typescript:server-code" });
      },
    },
  };
};
