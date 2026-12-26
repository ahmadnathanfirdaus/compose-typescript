import composeTs from "compose-typescript/vite";
import { loadEnv, type Plugin, type UserConfigFnObject } from "vite";
import type { SiteId } from "../shared/site.ts";
import docs from "./docs.ts";
import { ROOT, SITES } from "./sites.ts";

/** Only a stand-in, for builds on a computer. The workflow on GitHub sets VITE_SITE_URL. */
const PLACEHOLDER_URL = "https://compose-typescript.example";
const PORTS = { framework: 5173, ui: 5174 };

/** While working, each site has a server of its own. Links to the other site go on to that one. */
const otherServer = (site: SiteId): Plugin => ({
  name: "website:other-server",
  configureServer(server) {
    const other = `http://localhost:${PORTS[site === "ui" ? "framework" : "ui"]}`;
    server.middlewares.use((req, res, next) => {
      const isUi = /^\/ui(\/|$)/.test(req.url!);
      if (!req.headers.accept?.includes("text/html") || isUi === (site === "ui")) return next();
      res.writeHead(302, { Location: other + req.url }).end();
    });
  },
});

/** The settings of one of the two sites. They only differ in their folder and their address. */
export const siteConfig = (site: SiteId): UserConfigFnObject => ({ mode }) => {
  const url = loadEnv(mode, ROOT, "VITE_").VITE_SITE_URL || PLACEHOLDER_URL;
  return {
    root: SITES[site].root,
    base: site === "ui" ? "/ui/" : "/",
    publicDir: `${ROOT}public`,
    server: { port: PORTS[site], strictPort: true },
    plugins: [otherServer(site), docs(site), composeTs()],
    define: { "import.meta.env.VITE_SITE_URL": JSON.stringify(url.replace(/\/+$/, "")), "import.meta.env.VITE_SITE_ID": JSON.stringify(site) },
  };
};
