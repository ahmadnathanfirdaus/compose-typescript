import type { SiteId } from "./site.ts";

/** The folder of each site below the place where all of them are published. scripts/build.mjs puts them there. */
export const FOLDERS: Record<SiteId, string> = { framework: "", ui: "ui/", material: "material/" };
