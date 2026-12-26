import { createLibrary } from "../../shared/content/create-library.ts";
import { lookWord } from "./look-words.ts";

/** Only load() uses this. The mark lets the bundler leave all texts out of what visitors download; tests/site.test.ts checks that. */
export const library = /* @__PURE__ */ createLibrary({
  site: "material",
  texts: import.meta.glob<string>("../content/*/*.md", { query: "?raw", import: "default", eager: true }),
  // The same files that `examples/index.ts` runs.
  examples: import.meta.glob<string>("./examples/*/*.ts", { query: "?raw", import: "default", eager: true }),
  lookWord,
});
