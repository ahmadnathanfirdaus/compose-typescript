import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAst } from "vite";
import { createBundleReport } from "./bundle-report.js";
import { checkSources } from "./check-sources.js";
import { createPackageCheck, findComponentPackages } from "./component-packages.js";
import { createEditorPackages, installedEditorPackages } from "./editor-packages.js";
import { serveDevPages } from "./dev-pages.js";
import { createDevPanel } from "./dev-panel.js";
import { createErrorOverlay } from "./error-overlay.js";
import { fontImports } from "./font-imports.js";
import { analyzeModule, hotFooter } from "./hot-modules.js";
import { createLazyCode } from "./lazy-code.js";
import { isPageFile } from "./page-exports.js";
import { pictureFiles } from "./pictures/index.js";
import { picturesPackage } from "./pictures/pictures-package.js";
import { servePreviewPages } from "./preview-pages.js";
import { createPwa } from "./pwa/index.js";
import { createKeyTracker, createLambdaKeys, hash } from "./stable-keys.js";
import { keepOnServer } from "./server-only.js";
import { stripLogs } from "./strip-logs.js";
import { blankServerExports, stripServerExports } from "./strip-server-exports.js";
import { transformComposables } from "./transform-composables.js";
import { SERVER_BUNDLE, serverFileOf } from "./server-file.js";
import { checkDeployTo, writeDeployment } from "./deploy.js";
import { serverDirOf, writeSite } from "./write-site.js";

export { transformComposables };

/** Where the framework lives: linked next to the app, or installed in node_modules. */
const FRAMEWORK = fileURLToPath(new URL("..", import.meta.url)).replaceAll("\\", "/");

const composeTs = ({ entry = "/src/main.ts", server: givenServerEntry = "/src/server.ts", prerender = true, pwa: pwaOptions, debugLogs = false, devPanel = true, bundleReport = false, deployTo, pictures } = {}) => {
  checkDeployTo(deployTo);
  // "src/server.ts" and "./src/server.ts" mean the same file.
  const serverEntry = `/${givenServerEntry.replace(/^(\.?\/)+/, "")}`;
  let config;
  let pwa = null;
  /** The browser bundle is on the disk. Nothing else tells reliably that a build has not failed. */
  let isWritten = false;
  /** Hot reload is only for the browser side of the dev server. */
  let hotReload = false;
  const keys = createKeyTracker();
  const hotFiles = new Set();
  const lazyCode = createLazyCode();
  const errorOverlay = createErrorOverlay();
  const report = bundleReport && prerender ? createBundleReport(FRAMEWORK) : null;
  /** The report reads source maps. Without the option they would not be there, so they go again. */
  let hasMapsForReport = false;

  /** Edits to the framework itself always reload the page. */
  const isFramework = (file) => file.startsWith(`${FRAMEWORK}src/`);
  /** Components of others, installed in node_modules. They may be published as JavaScript. */
  const isPackage = createPackageCheck();
  /** The runtime must not transform itself. */
  const isSource = (file) => {
    if (isFramework(file)) return /\.tsx?$/.test(file) && !file.startsWith(`${FRAMEWORK}src/runtime/`);
    if (/\.tsx?$/.test(file) && !file.includes("/node_modules/")) return true;
    return /\.[cm]?[jt]sx?$/.test(file) && isPackage(file, config.root);
  };

  const mayHaveServerCode = (file) => isSource(file) && !isFramework(file);

  /** Dev version of the transform: stable keys, plus registration for hot reload when the module allows it. */
  const transformForDev = (code, ast, file, fileKey) => {
    const ids = keys.assign(file, ast, code);
    const { hot, signature, composables } = analyzeModule(ast, code);
    if (hot) hotFiles.add(file);
    else hotFiles.delete(file);
    return transformComposables(code, ast, fileKey, {
      memoize: true,
      keyOf: (node) => ids.get(node),
      lambdaKeyOf: createLambdaKeys(code, ids),
      append: hot ? hotFooter(fileKey, hash(signature), composables) : "",
    });
  };

  return [
    stripLogs({ keep: debugLogs }),
    fontImports(),
    pictureFiles(pictures),
    picturesPackage(),
    checkSources({ isChecked: (file) => isSource(file) && !isFramework(file) && !file.includes("/node_modules/") }),
    errorOverlay.plugin,
    devPanel && createDevPanel({ entry }),
    {
      // Before anything else reads the file, so that source maps do not have the server part in them either.
      name: "compose-typescript:server-source",
      enforce: "pre",
      async load(id) {
        if (config.command !== "build" || this.environment.config.consumer !== "client" || id.includes("?") || !mayHaveServerCode(id)) return null;
        const code = await readFile(id, "utf8").catch(() => null);
        if (code === null || !(isPageFile(id) || code.includes("loadLayout"))) return null;
        let ast;
        try {
          ast = parseAst(code, { lang: id.endsWith("x") ? "tsx" : "ts" });
        } catch {
          return null; // the bundler reads it as well, and says what is wrong
        }
        return blankServerExports(code, ast, { file: id, isPage: isPageFile(id) });
      },
    },
    {
      name: "compose-typescript:server-exports",
      enforce: "post",
      transform(code, id) {
        const file = id.split("?")[0];
        if (this.environment.config.consumer !== "client" || !mayHaveServerCode(file)) return null;
        const isPage = isPageFile(file);
        // A test looks like a browser, and is where loadLayout() gets tested.
        if (!isPage && (process.env.VITEST || !code.includes("loadLayout"))) return null;
        return stripServerExports(code, this.parse(code), { file, isPage }, hotReload ? (original) => ` /* ${hash(original)} */` : undefined);
      },
    },
    keepOnServer(serverEntry),
    createEditorPackages(FRAMEWORK),
    {
      name: "compose-typescript:lazy-code",
      enforce: "post",
      transform(code, id) {
        const file = id.split("?")[0];
        if (!isSource(file) || !lazyCode.isRelevant(code)) return null;
        const isBrowserBuild = config.command === "build" && this.environment.config.consumer === "client";
        return lazyCode.transform(this, code, id, hash(relative(config.root, file)), { isBrowserBuild });
      },
      generateBundle(_options, bundle) {
        if (this.environment.config.consumer === "client") lazyCode.readBundle(bundle, config.base);
      },
    },
    {
      name: "compose-typescript",
      enforce: "post", // after TypeScript is stripped, so plain JS gets parsed

      async config({ root = process.cwd(), build = {}, server = {} }, { command }) {
        hasMapsForReport = Boolean(report) && command === "build" && !build.ssr && !build.sourcemap;
        const { searchForWorkspaceRoot } = await import("vite");
        const packages = ["compose-typescript", ...findComponentPackages(resolve(root))];
        return {
          // This plugin has to see every composable, so Vite must not bundle or skip the framework and packages made with it.
          // The other one starts a worker from a file next to it, which bundling would leave behind.
          optimizeDeps: { exclude: [...packages, "compose-typescript-pictures"], include: installedEditorPackages(resolve(root)) },
          ssr: { noExternal: packages },
          // A linked package has a copy of its own to be tested with. Two runtimes on one page do not know each other.
          resolve: { dedupe: ["compose-typescript"] },
          build: {
            ...(hasMapsForReport && { sourcemap: "hidden" }),
            // For browsers without modulepreload, Vite adds code that asks for those files. It runs when the start file is there, and then
            // the page asks for them anyway.
            ...(build.modulePreload === undefined && { modulePreload: { polyfill: false } }),
          },
          define: {
            // Exported pages and those of the request handler have their styles in them.
            "import.meta.env.COMPOSE_TS_PAGES_HAVE_CSS": JSON.stringify(command === "build" && prerender),
            "import.meta.env.COMPOSE_TS_BUILD": JSON.stringify(command === "build"),
            // Without the option, everything about the service worker is dropped from the browser bundle.
            "import.meta.env.COMPOSE_TS_PWA": JSON.stringify(Boolean(pwaOptions && !pwaOptions.remove && (command === "build" || pwaOptions.dev))),
          },
          server: {
            // Vite adds this to what the project says, so a narrower list of its own has to stay narrow.
            fs: { allow: [...(server.fs?.allow ? [] : [searchForWorkspaceRoot(root)]), FRAMEWORK] },
            // A line in the console leads to the app that wrote it, also when the framework is linked.
            sourcemapIgnoreList: (file) => file.includes("node_modules") || file.startsWith(`${FRAMEWORK}src/`),
          },
        };
      },
      // One file for the server, so everything in it knows the same modules: a value of src/server.ts is the one that load() asks for.
      resolveId: (id) => (id === SERVER_BUNDLE ? `\0${id}` : undefined),
      load(id) {
        if (id !== `\0${SERVER_BUNDLE}`) return;
        const file = serverFileOf(config.root, serverEntry);
        const from = (path) => JSON.stringify(path.replaceAll("\\", "/"));
        return `export { default } from ${from(join(config.root, entry))};\n${file ? `export { default as server } from ${from(file)};` : "export const server = null;"}`;
      },
      configResolved(resolved) {
        config = resolved;
        if (pwaOptions && !config.build.ssr) pwa = createPwa(pwaOptions, config, { debugLogs });
        hotReload = config.command === "serve" && config.server.hmr !== false && !process.env.VITEST;
      },
      transformIndexHtml: {
        order: "post",
        handler: (html) => (pwa && !pwa.isRemoved && config.command === "serve" ? html.replace("</head>", `<link rel="manifest" href="${config.base}manifest.webmanifest"></head>`) : html),
      },
      configureServer(server) {
        pwa?.serveDev(server, entry);
        serveDevPages(server, entry, serverEntry, errorOverlay.addFailure);
      },
      configurePreviewServer(server) {
        servePreviewPages(server);
      },
      transform(code, id) {
        const file = id.split("?")[0];
        if (!isSource(file)) return null;
        const [ast, fileKey] = [this.parse(code), hash(relative(config.root, file))];
        const isBrowser = this.environment.config.consumer === "client";
        if (hotReload && isBrowser && !isFramework(file) && !file.includes("/node_modules/")) return transformForDev(code, ast, file, fileKey);
        return transformComposables(code, ast, fileKey, { memoize: true });
      },
      /** Pages accept their own updates, so files they import have to ask for a reload explicitly. */
      hotUpdate({ type, file, modules }) {
        // A new or deleted page changes what import.meta.glob() finds, and Vite takes care of that.
        if (type !== "update") return;
        if (!hotReload || this.environment.name !== "client" || !modules.length) return;
        if (hotFiles.has(file) || !/\.(tsx?|jsx?|json)$/.test(file)) return;
        this.environment.hot.send({ type: "full-reload" });
        return [];
      },
      buildStart() {
        isWritten = false;
      },
      // Last of all, so it is not reached when another plugin fails.
      writeBundle: {
        order: "post", sequential: true,
        async handler(_options, bundle) {
          if (this.environment.config.consumer === "client" && !config.build.ssr) {
            report?.readBundle(bundle, config);
            if (hasMapsForReport) await report.removeMaps(bundle);
          }
          isWritten = true;
        },
      },
      async closeBundle(error) {
        // After a failed build there is nothing to export, and a second error would hide the first.
        if (config.command !== "build" || config.build.ssr || !prerender || !isWritten || error) return;
        await writeSite(config, { lazyCode, pwa, report, entry, plugins: () => composeTs({ entry, server: serverEntry, prerender: false, debugLogs, pictures }) });
        const serverDir = serverDirOf(config);
        await writeDeployment(deployTo, config, { outDir: resolve(config.root, config.build.outDir), serverDir, hasServer: existsSync(join(serverDir, "handler.mjs")) });
      },
    },
  ];
};

export default composeTs;
