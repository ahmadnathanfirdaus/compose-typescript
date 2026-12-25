/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Public address of the site, without a slash at the end. */
  readonly VITE_SITE_URL: string;
}

declare module "virtual:api" {
  import type { ApiEntry } from "../plugins/api-reference.ts";
  const api: ApiEntry[];
  export default api;
}
declare module "virtual:search" {
  import type { SearchEntry } from "./search/entries.ts";
  const entries: SearchEntry[];
  export default entries;
}
