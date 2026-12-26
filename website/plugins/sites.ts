import type { NavigationSection } from "../shared/navigation.ts";
import type { SiteId } from "../shared/site.ts";
import { SECTIONS as MATERIAL_SECTIONS } from "../material/src/navigation.ts";
import { SECTIONS as FRAMEWORK_SECTIONS } from "../src/navigation.ts";
import { SECTIONS as UI_SECTIONS } from "../ui/src/navigation.ts";
import { FRAMEWORK } from "./api-reference.ts";

export const ROOT = `${FRAMEWORK}website/`;

export interface SiteFiles {
  id: SiteId;
  /** Its folder, with a slash at the end. The texts are in `content` and the examples in `src/examples`. */
  root: string;
  sections: NavigationSection[];
}
export const SITES: Record<SiteId, SiteFiles> = {
  framework: { id: "framework", root: ROOT, sections: FRAMEWORK_SECTIONS },
  ui: { id: "ui", root: `${ROOT}ui/`, sections: UI_SECTIONS },
  material: { id: "material", root: `${ROOT}material/`, sections: MATERIAL_SECTIONS },
};
export const pathsOf = (site: SiteFiles): string[] => site.sections.flatMap((section) => section.pages.map((page) => page.path));
