import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkSources } from "./check-sources.js";
import { createPackageCheck, findComponentPackages } from "./component-packages.js";
import { serveDevPages } from "./dev-pages.js";
import { createDevPanel } from "./dev-panel.js";
import { createErrorOverlay } from "./error-overlay.js";
import { fontImports } from "./font-imports.js";
import { analyzeModule, hotFooter } from "./hot-modules.js";
import { createLazyCode } from "./lazy-code.js";
import { isPageFile } from "./page-exports.js";
import { servePreviewPages } from "./preview-pages.js";
import { createPwa } from "./pwa/index.js";
import { createKeyTracker, createLambdaKeys, hash } from "./stable-keys.js";
import { stripLogs } from "./strip-logs.js";
import { stripServerExports } from "./strip-server-exports.js";
import { transformComposables } from "./transform-composables.js";
import { writeSite } from "./write-site.js";

export { transformComposables };

/** Where the framework lives: linked next to the app, or installed in node_modules. */
const FRAMEWORK = fileURLToPath(new URL("..", import.meta.url)).replaceAll("\\", "/");

const composeTs = ({ entry = "/src/main.ts", prerender = true, pwa: pwaOptions, debugLogs = false, devPanel = true } = {}) => {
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
    checkSources({ isChecked: (file) => isSource(file) && !isFramework(file) && !file.includes("/node_modules/") }),
    errorOverlay.plugin,
    devPanel && createDevPanel(),
    {
      name: "compose-typescript:server-exports",
      enforce: "post",
      transform(code, id) {
        const file = id.split("?")[0];
        if (this.environment.config.consumer !== "client" || !isSource(file) || !isPageFile(file)) return null;
        return stripServerExports(code, this.parse(code), hotReload ? (original) => ` /* ${hash(original)} */` : undefined);
      },
    },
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

      async config({ root = process.cwd() }, { command }) {
        const { searchForWorkspaceRoot } = await import("vite");
        const packages = ["compose-typescript", ...findComponentPackages(resolve(root))];
        return {
          // This plugin has to see every composable, so Vite must not bundle or skip the framework and packages made with it.
          optimizeDeps: { exclude: packages },
          ssr: { noExternal: packages },
          // A linked package has a copy of its own to be tested with. Two runtimes on one page do not know each other.
          resolve: { dedupe: ["compose-typescript"] },
          define: {
            // Exported pages and those of the request handler have their styles in them.
            "import.meta.env.COMPOSE_TS_PAGES_HAVE_CSS": JSON.stringify(command === "build" && prerender),
            "import.meta.env.COMPOSE_TS_BUILD": JSON.stringify(command === "build"),
            // Without the option, everything about the service worker is dropped from the browser bundle.
            "import.meta.env.COMPOSE_TS_PWA": JSON.stringify(Boolean(pwaOptions && !pwaOptions.remove && (command === "build" || pwaOptions.dev))),
          },
          server: {
            fs: { allow: [searchForWorkspaceRoot(root), FRAMEWORK] },
            // A line in the console leads to the app that wrote it, also when the framework is linked.
            sourcemapIgnoreList: (file) => file.includes("node_modules") || file.startsWith(`${FRAMEWORK}src/`),
          },
        };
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
        serveDevPages(server, entry, errorOverlay.addFailure);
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
      writeBundle: { order: "post", sequential: true, handler: () => { isWritten = true; } },
      async closeBundle(error) {
        // After a failed build there is nothing to export, and a second error would hide the first.
        if (config.command !== "build" || config.build.ssr || !prerender || !isWritten || error) return;
        await writeSite(config, { entry, lazyCode, pwa, plugins: () => composeTs({ entry, prerender: false, debugLogs }) });
      },
    },
  ];
};

export default composeTs;
