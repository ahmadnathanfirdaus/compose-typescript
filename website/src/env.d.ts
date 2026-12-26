/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Public address of the site, without a slash at the end. */
  readonly VITE_SITE_URL: string;
  /** Which of the two sites this is. */
  readonly VITE_SITE_ID: "framework" | "ui";
}

declare module "virtual:api" {
  import type { ApiEntry, ApiLook } from "../plugins/api-reference.ts";
  const api: ApiEntry[];
  export default api;
  export const looks: ApiLook[];
}
declare module "virtual:search" {
  import type { SearchEntry } from "../shared/search/entries.ts";
  const entries: SearchEntry[];
  export default entries;
}
