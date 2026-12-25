import { joinLocale, type I18nConfig } from "../i18n/locale.ts";
import type { RouterConfig } from "../router/load-page.ts";
import { loadsPerRequest } from "../router/page-code.ts";
import type { PagePayload } from "../router/page.ts";
import { withBase } from "../router/urls.ts";
import { safeJson } from "./head.ts";

const ELEMENT_ID = "compose-typescript-data";
/** Served by the Vite plugin in dev; in the build output every page has its own data.json. */
const DEV_ENDPOINT = "/__compose-typescript/data";
export const DATA_FILE = "/data.json";

export interface EmbeddedPayload extends PagePayload {
  /** Which page the data belongs to, because some hosts answer unknown addresses with another page. */
  url: string;
  /** Parts from lazyComposable() that are in the HTML. Their code has to be there before the page is taken over. */
  lazy?: string[];
}

export const embedPayload = (payload: EmbeddedPayload): string =>
  `<script id="${ELEMENT_ID}" type="application/json">${safeJson(payload)}</script>`;

export const readEmbeddedPayload = (): EmbeddedPayload | null => {
  const el = document.getElementById(ELEMENT_ID);
  return el ? (JSON.parse(el.textContent ?? "null") as EmbeddedPayload | null) : null;
};

export const createPayloadFetcher = (i18n: I18nConfig): NonNullable<RouterConfig["fetchPayload"]> => async (match, signal) => {
  const query = loadsPerRequest(match.route) ? match.search : "";
  const path = joinLocale(match.path, match.locale, i18n);
  const url = import.meta.env.DEV
    ? `${withBase(DEV_ENDPOINT)}?path=${encodeURIComponent(path + query)}`
    : withBase(`${path === "/" ? "" : path}${DATA_FILE}${query}`);
  const response = await fetch(url, { signal });
  // Some hosts answer missing files with index.html.
  const isJson = response.headers.get("content-type")?.includes("json");
  if (response.status === 404 || (response.ok && !isJson)) return { status: 404 };
  if (!response.ok) throw new Error(`Could not fetch the page data (HTTP ${response.status}).`);
  return (await response.json()) as PagePayload;
};
