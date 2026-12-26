import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describeError } from "./error-place.js";

const SERVER_FILES = fileURLToPath(new URL("./server/", import.meta.url));

/** Next to the browser build and not in it, because everything in there is public. */
export const serverDirOf = (config) => `${resolve(config.root, config.build.outDir)}-server`;

/** Bundles the app for the server so image and font URLs match the browser bundle exactly. */
const bundleForServer = async (config, entry, plugins) => {
  const { build } = await import("vite");
  const folder = join(config.root, "node_modules/.compose-typescript");
  await mkdir(folder, { recursive: true });
  const outDir = await mkdtemp(join(folder, "prerender-"));
  const bundling = build({
    root: config.root,
    base: config.base,
    mode: config.mode,
    configFile: config.configFile ?? false,
    ...(!config.configFile && { plugins: plugins() }),
    logLevel: "error",
    publicDir: false,
    build: {
      ssr: join(config.root, entry), outDir, emptyOutDir: true, copyPublicDir: false,
      // For the places in error messages. It is not kept.
      sourcemap: true,
      // One file: edge runtimes often cannot load more code later.
      rollupOptions: { output: { entryFileNames: "app.mjs", codeSplitting: false } },
    },
    ssr: { noExternal: true },
  });
  await bundling.catch(async (error) => {
    await rm(outDir, { recursive: true, force: true });
    throw error;
  });
  return outDir;
};

const loadApp = async (outDir, entry) => {
  const { default: app } = await import(pathToFileURL(join(outDir, "app.mjs")).href);
  if (!app?.renderPage) throw new Error(`${entry} needs "export default createApp({ ... })".`);
  return app;
};

const explain = async (config, what, work) => {
  try {
    return await work();
  } catch (cause) {
    throw new Error(`${what}: ${describeError(cause, config.root)}`, { cause });
  }
};
/** The address belongs in the message: load() often fails for one page out of many. */
const forPage = (config, url, work) => explain(config, `Could not export ${url}`, work);

/** A folder with something else in it is left alone. */
const prepareServerDir = async (dir) => {
  const existing = await readdir(dir).catch(() => []);
  if (existing.length && !existing.includes("handler.mjs")) throw new Error(`${dir} already exists and is not from an earlier build. Rename one of the two.`);
  await rm(dir, { recursive: true, force: true });
};

const writeServer = async (config, bundle, files) => {
  const outDir = resolve(config.root, config.build.outDir);
  const dir = serverDirOf(config);
  await mkdir(dir, { recursive: true });
  for (const name of (await readdir(bundle)).filter((n) => /\.m?js$/.test(n))) {
    await writeFile(join(dir, name), (await readFile(join(bundle, name), "utf8")).replace(/\n\/\/# sourceMappingURL=\S+\s*$/, "\n"));
  }
  for (const name of await readdir(SERVER_FILES)) await copyFile(join(SERVER_FILES, name), join(dir, name));
  const values = { files, base: config.base, publicDir: `${relative(dir, outDir).replaceAll("\\", "/")}/`, assetsDir: config.build.assetsDir };
  await writeFile(join(dir, "files.mjs"), Object.entries(values).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};\n`).join(""));
  config.logger.info(`  server  ${relative(config.root, join(dir, "handler.mjs"))}`);
};

/** A static host cannot send people on by itself. The script also takes along what comes after the "?", and the refresh works without scripts. */
const redirectPage = (target) => {
  const href = target.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const address = JSON.stringify(target).replace(/</g, "\\u003c");
  const script = /[?#]/.test(target) ? "" : `<script>location.replace(${address}+location.search+location.hash)</script>`;
  return `<!doctype html><meta charset="utf-8">${script}<meta http-equiv="refresh" content="0;url=${href}"><link rel="canonical" href="${href}"><a href="${href}">${href}</a>`;
};

/**
 * Everything after the browser bundle: one index.html per exported page with its data.json, 404.html, and the sitemap;
 * a single shell for apps that render in the browser; a request handler when pages are made per request; and what
 * makes the app installable.
 */
export const writeSite = async (config, { entry, lazyCode, plugins, pwa }) => {
  const outDir = resolve(config.root, config.build.outDir);
  const written = await readFile(join(outDir, "index.html"), "utf8");
  await prepareServerDir(serverDirOf(config));
  const bundle = await bundleForServer(config, entry, plugins);
  const hadSourceMaps = process.sourceMapsEnabled;
  process.setSourceMapsEnabled(true);
  const write = async (name, content) => {
    if (name.split(/[\\/]/).includes("..")) throw new Error(`Invalid path: ${name}`);
    const file = join(outDir, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
    if (!name.endsWith("data.json")) config.logger.info(`  html  ${relative(config.root, file)}`);
  };

  try {
    const app = await loadApp(bundle, entry);
    const caught = [];
    app.setErrorLog((error) => caught.push(error));
    /** A page with parts that load later is composed more than once, so the same error can come up again. */
    const warnAboutFallbacks = (url) => {
      for (const text of new Set(caught.splice(0).map((error) => describeError(error, config.root)))) {
        config.logger.warn(`  ${url} shows the fallback of an ErrorBoundary: ${text}`);
      }
    };
    const routes = await explain(config, "Could not read the pages", () => app.listRoutes());
    // After the pages, because a theme is only known once something uses it.
    const template = pwa ? pwa.addTags(written, app.colors) : written;
    const moduleOf = (file) => join(file.startsWith("/") ? config.root : dirname(join(config.root, entry)), file).replaceAll("\\", "/");
    const files = {
      template, lazy: lazyCode.filesOfParts(),
      pages: Object.fromEntries(routes.map(({ pattern, file }) => [pattern, lazyCode.filesOfPage(moduleOf(file))])),
      texts: Object.fromEntries(routes.map(({ pattern, file }) => [pattern, lazyCode.textsOfPage(moduleOf(file))])),
    };
    const shell = app.renderShell(files);
    const hasServer = routes.some((r) => r.rendering === "server");

    if (routes.every((r) => r.rendering === "browser")) {
      await write("index.html", app.fillTemplate(template, shell));
      return await pwa?.write({ app, routes, files, shell: config.base });
    }

    const { urls, skipped } = await explain(config, "Could not read the pages", () => app.listPages());
    const exported = [];
    for (const url of urls) {
      const payload = await forPage(config, url, () => app.loadPayload(url));
      if (payload.status === 404) {
        config.logger.warn(`  Skipped: ${url} has no data`);
        continue;
      }
      const folder = decodeURIComponent(url);
      if (payload.redirect) {
        await write(join(folder, "index.html"), redirectPage(payload.redirect));
        await write(join(folder, "data.json"), JSON.stringify(payload));
        continue;
      }
      const page = await forPage(config, url, () => app.renderPage(url, payload, files));
      warnAboutFallbacks(url);
      await write(join(folder, "index.html"), app.fillTemplate(template, page));
      if (page.hasData) await write(join(folder, "data.json"), JSON.stringify(payload));
      exported.push(url);
    }
    const missing = await forPage(config, "/404", async () => app.renderPage("/404", await app.loadPayload("/404"), files));
    warnAboutFallbacks("/404");
    await write("404.html", app.fillTemplate(template, missing));
    // Hosts that look for the nearest one find that of the language. The others show the one above, and the browser asks for the data.
    for (const locale of app.locales.slice(1)) {
      const url = `/${locale}/404`;
      const payload = await forPage(config, url, () => app.loadPayload(url));
      const page = await forPage(config, url, () => app.renderPage(url, payload, files));
      await write(`${locale}/404.html`, app.fillTemplate(template, page));
      if (page.hasData) await write(`${locale}/404/data.json`, JSON.stringify(payload));
    }
    // Vite left its own index.html behind; without a page of that address it would hide the one made by the server.
    if (!urls.includes("/")) await rm(join(outDir, "index.html"), { force: true });
    for (const [name, content] of Object.entries(app.siteFiles(urls))) await write(name, content);

    for (const pattern of skipped) {
      const { rendering } = routes.find((r) => r.pattern === pattern);
      if (rendering === "export") config.logger.warn(`  Skipped: ${pattern} has no staticPaths()`);
    }
    const needsFallback = !hasServer && skipped.some((pattern) => routes.find((r) => r.pattern === pattern).rendering === "browser");
    if (hasServer) await writeServer(config, bundle, files);
    if (needsFallback) {
      await write("200.html", app.fillTemplate(template, shell));
      config.logger.warn("  Some pages render in the browser for addresses that are not known here. Let the host answer those with 200.html.");
    }
    await pwa?.write({ app, routes, files, exported, ...(needsFallback && { shell: `${config.base}200.html` }) });
  } finally {
    process.setSourceMapsEnabled(hadSourceMaps);
    await rm(bundle, { recursive: true, force: true });
  }
};
