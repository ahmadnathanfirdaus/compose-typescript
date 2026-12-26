import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { toRegExpSource } from "./addresses.js";
import { buildWorker } from "./build-worker.js";
import { createManifest, isPlainColor } from "./manifest.js";
import { readQueue, readRules } from "./worker-config.js";

const MANIFEST = "manifest.webmanifest";
const WORKER = "sw.js";
const hashOf = (content) => createHash("sha256").update(content).digest("base64url").slice(0, 12);
const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The installable part of an app: manifest, tags in the HTML, and the service worker. */
export const createPwa = (options, config, { debugLogs = false } = {}) => {
  const { base } = config;
  const readPublicFile = (path) => {
    try {
      return readFileSync(join(config.publicDir, path));
    } catch {
      return null;
    }
  };
  // Right away, so a mistake shows before the long part of the build.
  const rules = readRules(options.rules, base);
  const queue = readQueue(options.queue, base);

  const readManifest = (colors) => {
    const { manifest, errors, warnings } = createManifest(options, { base, colors, readPublicFile });
    if (errors.length) throw new Error(`The pwa option has mistakes:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    return { manifest, warnings };
  };
  if (!options.remove) readManifest();

  return {
    readManifest,
    isRemoved: Boolean(options.remove),

    /** Tags that the template does not have yet. */
    addTags(template, colors) {
      if (options.remove) return template;
      const { manifest } = readManifest(colors);
      const icon = manifest.icons.find((i) => i.type === "image/png" && !i.purpose.includes("maskable")) ?? manifest.icons.find((i) => i.type === "image/png");
      const themes = [["light", options.themeColor ?? colors.light.surface], ["dark", options.themeColorDark ?? colors.dark.surface]].filter(([, color]) => color && isPlainColor(color));
      const tags = [
        !/rel=["']?manifest/.test(template) && `<link rel="manifest" href="${base}${MANIFEST}">`,
        icon && !/rel=["']?apple-touch-icon/.test(template) && `<link rel="apple-touch-icon" href="${escape(icon.src)}">`,
        !/name=["']?theme-color/.test(template) && themes.map(([mode, color]) => `<meta name="theme-color" media="(prefers-color-scheme: ${mode})" content="${escape(color)}">`).join(""),
        !/name=["']?apple-mobile-web-app-title/.test(template) && `<meta name="apple-mobile-web-app-title" content="${escape(manifest.short_name ?? manifest.name)}">`,
      ];
      return template.replace("</head>", () => `${tags.filter(Boolean).join("")}</head>`);
    },

    /** Writes the manifest and the worker, once every other file of the build is there. */
    async write({ app, routes, files, exported = [], shell }) {
      const outDir = resolve(config.root, config.build.outDir);
      const log = (name) => config.logger.info(`  pwa  ${relative(config.root, join(outDir, name))}`);
      if (options.remove) {
        await writeFile(join(outDir, WORKER), await buildWorker(config, null, { base, isRemoved: true }));
        return log(WORKER);
      }
      const { manifest, warnings } = readManifest(app.colors);
      for (const warning of warnings) config.logger.warn(`  pwa: ${warning}`);
      await writeFile(join(outDir, MANIFEST), JSON.stringify(manifest));
      log(MANIFEST);

      const all = (await readdir(outDir, { recursive: true, withFileTypes: true })).filter((f) => f.isFile())
        .map((f) => relative(outDir, join(f.parentPath, f.name)).replaceAll("\\", "/")).filter((name) => name !== WORKER && !name.endsWith(".map"));
      const isHashed = (name) => name.startsWith(`${config.build.assetsDir}/`) && /-[\w-]{8}\.\w+$/.test(name);
      const assets = all.filter(isHashed);

      const start = new Set();
      /** A page is only of use offline together with its own files. */
      const addPage = async (file, url) => {
        start.add(url);
        const html = await readFile(join(outDir, file), "utf8");
        for (const name of assets) if (html.includes(`="${base}${name}"`)) start.add(base + name);
      };
      // Asked for the way browsers do: many hosts send /index.html on to /.
      if (shell) {
        await addPage(shell === base ? "index.html" : shell.slice(base.length), shell);
        // The code of the page the app opens with. Other pages are kept once they were visited.
        const first = routes.find((r) => new RegExp(r.addresses).test(manifest.start_url.split(/[?#]/)[0]));
        for (const file of (first && files.pages[first.pattern]) ?? []) start.add(file);
      }
      const offline = {};
      if (options.offline && !(shell && routes.every((r) => r.rendering === "browser"))) {
        for (const locale of app.locales) {
          const language = locale === app.locales[0] ? "" : locale;
          const path = `${language && `/${language}`}${options.offline}`;
          if (!exported.includes(path)) throw new Error(`pwa: the offline page ${path} is not an exported page of this app.`);
          offline[language] = `${base}${path.slice(1)}/`;
          await addPage(`${path.slice(1)}/index.html`, offline[language]);
        }
      }
      const extra = (options.precache ?? []).map((pattern) => ({ pattern, matches: new RegExp(toRegExpSource(pattern, base)) }));
      for (const { pattern, matches } of extra) {
        const found = all.filter((name) => matches.test(base + name));
        if (!found.length) config.logger.warn(`  pwa: nothing in the build matches ${pattern} from precache.`);
        for (const name of found) start.add(base + name);
      }

      const fileOf = (url) => (url === base ? "index.html" : url.endsWith("/") ? `${url.slice(base.length)}index.html` : url.slice(base.length));
      const precache = await Promise.all([...start].map(async (url) =>
        [url, isHashed(url.slice(base.length)) ? null : hashOf(await readFile(join(outDir, fileOf(url))))]));
      const pagesWith = (rendering) => routes.filter((r) => r.rendering === rendering && r.pattern !== "/404").map((r) => r.addresses);
      const worker = {
        version: hashOf(JSON.stringify(precache)), name: manifest.name, base, precache, assets: assets.map((name) => base + name),
        shell: shell ?? null, pages: { browser: pagesWith("browser"), exported: [...pagesWith("export"), ...(shell ? [] : pagesWith("browser"))] },
        files: all.filter((name) => !name.includes("/") && !name.endsWith(".html")).map((name) => base + name), offline, rules, queue,
        badge: options.badge && base + options.badge.slice(1),
      };
      await writeFile(join(outDir, WORKER), await buildWorker(config, options.worker, worker, { debugLogs }));
      log(WORKER);
    },

    /** The manifest while developing, and with `dev` a worker that only does push messages and the queue. */
    serveDev(server, entry) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url ?? "/", "http://localhost").pathname;
        if (path !== base + MANIFEST && !(options.dev && path === base + WORKER)) return next();
        try {
          const { default: app } = await server.ssrLoadModule(entry);
          const { manifest } = readManifest(app.colors);
          const isManifest = path.endsWith(MANIFEST);
          const empty = { version: "dev", base, name: manifest.name, precache: [], assets: [], shell: null, pages: { browser: [], exported: [] }, files: [], offline: {}, rules: [], queue };
          res.setHeader("Content-Type", isManifest ? "application/manifest+json" : "text/javascript");
          res.setHeader("Cache-Control", "no-cache");
          res.end(isManifest ? JSON.stringify(manifest) : await buildWorker(config, options.worker, empty, { minify: false, debugLogs: true }));
        } catch (error) {
          next(error);
        }
      });
    },
  };
};
