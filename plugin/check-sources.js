import { relative } from "node:path";
import { parseAst } from "vite";
import { checkComposables } from "./checks/index.js";

/** `src/pages/index.ts:4:28`, the line itself, and what to do instead. */
const describe = (file, code, { rule, name, message, help }) => {
  const before = code.slice(0, name.start).split("\n");
  const line = before.length;
  return `${file}:${line}:${before.at(-1).length + 1}  ${message}\n  ${line} | ${code.split("\n")[line - 1].trim()}\n  ${help} (${rule})`;
};

/**
 * Warns about mistakes that only show when somebody clicks, or that fail far from where they were made.
 * It runs before all other plugins, so it reads what people wrote and the places are right.
 */
export const checkSources = ({ isChecked }) => {
  let config;
  /** File -> the text that was checked last. The browser and the server ask for the same file. */
  const checked = new Map();
  return {
    name: "compose-typescript:checks",
    enforce: "pre",
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      if (config.command === "build") checked.clear();
    },
    transform: {
      filter: { id: /\.tsx?(\?|$)/ },
      handler(code, id) {
        const [file, query = ""] = id.split("?");
        // The build for the server repeats what the browser build has said, and tests are not the place to hear it.
        if ((config.command === "build" && this.environment.config.consumer !== "client") || process.env.VITEST) return null;
        if (/(^|&)(raw|url|worker|sharedworker)\b/.test(query) || !isChecked(file) || checked.get(file) === code) return null;
        checked.set(file, code);
        let ast;
        try {
          ast = parseAst(code, { lang: file.endsWith("x") ? "tsx" : "ts" });
        } catch {
          return null; // the bundler reports it, with the right place
        }
        const name = relative(config.root, file).replaceAll("\\", "/");
        let found = [];
        try {
          found = checkComposables(ast, code);
        } catch (error) {
          // A hint is never worth a failed build.
          config.logger.warn(`Could not look for mistakes with composables in ${name}: ${error.message}`);
        }
        if (found.length) config.logger.warn(`\n${found.map((report) => describe(name, code, report)).join("\n\n")}\n`, { timestamp: config.command === "serve" });
        return null;
      },
    },
  };
};
