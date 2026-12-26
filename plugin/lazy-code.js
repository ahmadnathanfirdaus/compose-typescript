import MagicString from "magic-string";
import { isPageFile, readPageExports } from "./page-exports.js";

const visitAll = (node, visit) => {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((child) => visitAll(child, visit));
  visit(node);
  for (const key in node) if (key !== "type" && key !== "start" && key !== "end") visitAll(node[key], visit);
};

/** The import() inside `() => import("./x.ts")` or `() => import("./x.ts").then(...)`. */
const importIn = (node) => {
  let found = null;
  visitAll(node, (n) => {
    if (n.type === "ImportExpression" && typeof n.source.value === "string") found ??= n.source.value;
  });
  return found;
};

/** The languages of createStringResources({ default, translations: { en } }), each with what stands for it. */
const textsIn = (call) => {
  const propertiesOf = (node) => (node?.type === "ObjectExpression" ? node.properties.filter((p) => p.type === "Property") : []);
  const nameOf = ({ key }) => String(key.name ?? key.value);
  return propertiesOf(call.arguments[0]).flatMap((p) =>
    nameOf(p) === "default" ? [["", p.value]] : nameOf(p) === "translations" ? propertiesOf(p.value).map((q) => [nameOf(q), q.value]) : []);
};

/**
 * Follows code that is downloaded later, so the HTML can name the files a page needs and they arrive with it.
 *  - Every lazyComposable() gets an id that is the same on the server and in the browser.
 *  - In builds, entries of a lazy import.meta.glob() get what the browser has to know before the download:
 *      () => import("./pages/a.ts")  ->  Object.assign(() => import("./pages/a.ts"), { hasLoad: true })
 *  - Texts of createStringResources() that are downloaded per language, so the page of a language names them too.
 */
export const createLazyCode = () => {
  /** id of a lazyComposable -> module */
  const parts = new Map();
  /** Modules of lazy pages. */
  const pages = new Set();
  /** Module with texts -> its language, "" for the default */
  const texts = new Map();
  /** module of a page -> language -> addresses of its texts */
  let textsOf = () => ({});
  /** module -> addresses of its files */
  let filesOf = () => [];

  return {
    isRelevant: (code) => code.includes("lazyComposable(") || code.includes("createStringResources(") || (code.includes("import(") && code.includes("/pages/")),

    /** `context` is the plugin context of the module that is transformed. */
    async transform(context, code, id, fileKey, { isBrowserBuild }) {
      const s = new MagicString(code);
      const work = [];
      let count = 0;
      visitAll(context.parse(code), (node) => {
        if (node.type === "CallExpression" && node.callee.type === "Identifier" && node.callee.name === "lazyComposable" && node.arguments.length) {
          if (node.arguments.length > 2) return;
          const key = `${fileKey}:l${count++}`;
          s.appendLeft(node.arguments.at(-1).end, `${node.arguments.length === 1 ? ", {}" : ""}, "${key}"`);
          const source = importIn(node.arguments[0]);
          if (isBrowserBuild && source) work.push(async () => void parts.set(key, (await context.resolve(source, id))?.id));
        }
        if (isBrowserBuild && node.type === "CallExpression" && node.callee.name === "createStringResources") {
          for (const [locale, value] of textsIn(node)) {
            const source = value.type === "ArrowFunctionExpression" && importIn(value);
            if (source) work.push(async () => void texts.set((await context.resolve(source, id))?.id, locale));
          }
        }
        const isGlobEntry = node.type === "Property" && node.value.type === "ArrowFunctionExpression" && node.value.body.type === "ImportExpression";
        if (!isBrowserBuild || !isGlobEntry || !isPageFile(String(node.key.value))) return;
        work.push(async () => {
          const page = (await context.resolve(node.value.body.source.value, id))?.id;
          if (!page) return;
          pages.add(page);
          s.prependRight(node.value.start, "Object.assign(").appendLeft(node.value.end, `, ${JSON.stringify(await readPageExports(page))})`);
        });
      });
      await Promise.all(work.map((run) => run()));
      return s.hasChanged() ? { code: s.toString(), map: s.generateMap({ hires: "boundary" }) } : null;
    },

    /** Called with the finished browser bundle. */
    readBundle(bundle, base) {
      const chunkOf = new Map();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "chunk") for (const module of chunk.moduleIds) chunkOf.set(module, chunk);
      }
      const collect = (chunk, seen = new Set()) => {
        if (!chunk || chunk.isEntry || seen.has(chunk)) return [];
        seen.add(chunk);
        const styles = [...(chunk.viteMetadata?.importedCss ?? [])];
        return [chunk.fileName, ...styles, ...chunk.imports.flatMap((name) => collect(bundle[name], seen))];
      };
      const known = new Map([...pages, ...parts.values()].map((module) => [module, collect(chunkOf.get(module)).map((file) => base + file)]));
      filesOf = (module) => known.get(module) ?? [];

      const chunksOf = (chunk, seen = new Set()) => {
        if (!chunk || seen.has(chunk)) return seen;
        seen.add(chunk);
        for (const name of chunk.imports) chunksOf(bundle[name], seen);
        return seen;
      };
      const entries = Object.values(bundle).filter((chunk) => chunk.type === "chunk" && chunk.isEntry);
      const byPage = new Map();
      textsOf = (module) => {
        if (!byPage.has(module)) {
          const found = {};
          const seen = new Set();
          // Also what the layout brings, which is in the first file.
          for (const chunk of [chunkOf.get(module), ...entries]) chunksOf(chunk, seen);
          for (const name of new Set([...seen].flatMap((chunk) => chunk.dynamicImports))) {
            const locale = texts.get(bundle[name]?.facadeModuleId);
            if (locale !== undefined) (found[locale] ??= []).push(base + name);
          }
          byPage.set(module, found);
        }
        return byPage.get(module);
      };
    },

    filesOfPage: (module) => filesOf(module),
    textsOfPage: (module) => textsOf(module),
    filesOfParts: () => Object.fromEntries([...parts].map(([key, module]) => [key, filesOf(module)])),
  };
};
