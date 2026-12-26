import type { Site } from "../shared/site.ts";
import { examples } from "./examples/index.ts";
import { SECTIONS } from "./navigation.ts";

export const SITE: Site = { id: "framework", sections: SECTIONS, examples, searchHint: "Type a word, such as remember, Row, or upload." };
