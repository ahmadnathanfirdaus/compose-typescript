/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** Public address of the site, without a slash at the end. */
  readonly VITE_SITE_URL: string;
  /** Which of the sites this is. */
  readonly VITE_SITE_ID: import("../shared/site.ts").SiteId;
}

declare module "virtual:api" {
  const api: import("../plugins/api-reference.ts").ApiEntry[];
  export default api;
  /** By design system. */
  export const looks: import("../plugins/api-reference.ts").ApiLooks;
}
declare module "virtual:search" {
  const entries: import("../shared/search/entries.ts").SearchEntry[];
  export default entries;
}
