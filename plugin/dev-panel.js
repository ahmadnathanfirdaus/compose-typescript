import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { browserPlace } from "./browser-place.js";
import { isFrameworkFile, mapPlace, packageOf, readFrames } from "./error-place.js";
import { readReport } from "./page-report.js";
import { hash } from "./stable-keys.js";

/** Loaded with the page. It only draws the handle, and fetches the rest when somebody opens the panel. */
const CLIENT = "/@compose-typescript/dev-panel";
const CLIENT_FILE = fileURLToPath(new URL("../src/dev/panel/start.ts", import.meta.url)).replaceAll("\\", "/");
const FRAMEWORK = fileURLToPath(new URL("..", import.meta.url)).replaceAll("\\", "/");
/** The panel asks here where things are in the source. */
const ENDPOINT = "/__compose-typescript/inspect";
const LOCALS_FILE = "/src/runtime/composition-local.ts";

const offsetPlace = (code, offset) => {
  const before = code.slice(0, offset).split("\n");
  return { line: before.length, column: before.at(-1).length + 1 };
};
const readSource = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return ""; // made up by a tool
  }
};

/** The variable that a call fills, such as `open` in `const open = $r("k3f:2", remember, ...)`. */
const variableBefore = (code, offset) => {
  const line = code.slice(code.lastIndexOf("\n", offset) + 1, offset);
  return /(?:const|let|var)\s+([\w$]+|\{[^}]*\}|\[[^\]]*\])\s*=\s*[^=;]*$/.exec(line)?.[1] ?? null;
};

/** Finds composables, state, and lines of the log in the source, for the developer panel. Only in the dev server. */
export const createDevPanel = () => {
  let server;

  /** As people know a file: from the folder of the app on, or with the name of its package. */
  const nameOf = (file) => {
    if (isFrameworkFile(file)) return `compose-typescript/${file.slice(FRAMEWORK.length)}`;
    const name = relative(server.config.root, file).replaceAll("\\", "/");
    return packageOf(file) ? name.slice(name.lastIndexOf("node_modules/") + "node_modules/".length) : name;
  };
  const named = (place) => place && { ...place, name: `${nameOf(place.file)}:${place.line}:${place.column}` };
  /** Every file the browser has, by the first part of the keys of its calls. */
  const modulesByKey = () => {
    const modules = new Map();
    for (const module of server.environments.client.moduleGraph.idToModuleMap.values()) {
      if (module.file && module.transformResult) modules.set(hash(relative(server.config.root, module.file)), module);
    }
    return modules;
  };
  const originOf = (file) => (isFrameworkFile(file) ? "framework" : packageOf(file) ? "package" : "app");

  /** The key of a call is in the code as it was sent, so nothing has to be kept while files are transformed. */
  const callPlace = (modules, key) => {
    const module = modules.get(key.split(":")[0]);
    const { code, map } = module?.transformResult ?? {};
    const quoted = code?.indexOf(`("${key}"`) ?? -1;
    if (quoted < 0) return null;
    const start = code.slice(0, quoted).search(/\$[cr](?:\$\d+)?$/);
    if (start < 0) return null;
    const at = { file: module.file, ...offsetPlace(code, start) };
    return { place: named(map?.mappings ? mapPlace(map, code, at) : at), variable: variableBefore(code, start) };
  };

  const definitionPlace = (modules, { file: key, name }) => {
    const file = modules.get(key)?.file;
    if (!file || !/^[\w$]+$/.test(name)) return null;
    const lines = readSource(file).split("\n");
    const pattern = new RegExp(`\\b(?:const|let|var|function)\\s+${name.replaceAll("$", "\\$")}\\b`);
    const index = lines.findIndex((line) => pattern.test(line));
    return named({ file, line: Math.max(index, 0) + 1, column: index < 0 ? 1 : lines[index].indexOf(name, pattern.exec(lines[index]).index) + 1 });
  };

  /** The first line of the app in a stack. */
  const stackPlace = async (stack) => {
    for (const frame of readFrames(stack)) {
      const place = await browserPlace(server, frame);
      if (place && originOf(place.file) === "app") return named(place);
    }
    return null;
  };

  /** A CompositionLocal does not know its own name, but the line that makes it does. */
  const localName = async (stack) => {
    for (const frame of readFrames(stack)) {
      if (frame.address.includes(LOCALS_FILE)) continue;
      const place = await browserPlace(server, frame);
      const line = place && readSource(place.file).split("\n")[place.line - 1];
      return /(?:const|let|static|readonly)\s+([\w$]+)/.exec(line ?? "")?.[1] ?? null;
    }
    return null;
  };

  const answer = async (req, res) => {
    const report = await readReport(req, res);
    if (!report) return;
    const { files = false, calls = [], definitions = [], stacks = [], locals = [] } = report;
    const modules = modulesByKey();
    const body = {
      ...(files && { files: Object.fromEntries([...modules].map(([key, { file }]) => [key, { file, name: nameOf(file), origin: originOf(file) }])) }),
      calls: calls.map((key) => callPlace(modules, key)),
      definitions: definitions.map((definition) => definitionPlace(modules, definition)),
      stacks: await Promise.all(stacks.map(stackPlace)),
      locals: await Promise.all(locals.map(localName)),
    };
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(body));
  };

  return {
    name: "compose-typescript:dev-panel",
    apply: "serve",
    resolveId: (id) => (id === CLIENT ? id : undefined),
    load: (id) => (id === CLIENT ? `import ${JSON.stringify(CLIENT_FILE)};` : undefined),
    configureServer(devServer) {
      server = devServer;
      server.middlewares.use((req, res, next) => {
        if (!req.url?.split("?")[0].endsWith(ENDPOINT)) return next();
        answer(req, res).catch(next);
      });
    },
    transformIndexHtml: () => [{ tag: "script", attrs: { type: "module", src: `${server.config.base}${CLIENT.slice(1)}` }, injectTo: "head-prepend" }],
  };
};
