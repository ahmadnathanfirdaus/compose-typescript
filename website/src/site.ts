import { plainParts } from "../shared/compose-ui/plain-parts.ts";
import type { Site } from "../shared/site.ts";
import { examples } from "./examples/index.ts";
import { SECTIONS } from "./navigation.ts";

export const SITE: Site = { id: "framework", sections: SECTIONS, examples, ...plainParts };
