import { plainParts } from "../../shared/compose-ui/plain-parts.ts";
import type { Site } from "../../shared/site.ts";
import { examples } from "./examples/index.ts";
import { SECTIONS } from "./navigation.ts";

export const SITE: Site = { id: "ui", sections: SECTIONS, examples, ...plainParts };

/** Every page says which Compose UI this is, because the one of Android has the same name. */
export const titled = (title: string): string => `${title} | Compose UI for compose-typescript`;
