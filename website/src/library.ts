import { componentPagesIn, createLibrary } from "../shared/content/create-library.ts";

const texts = import.meta.glob<string>("../content/*/*.md", { query: "?raw", import: "default", eager: true });
const uiTexts = import.meta.glob<string>("../ui/content/*/*.md", { query: "?raw", import: "default", eager: true });

/** Where every component is now. Most went to Compose UI, and a few, such as Link, to another page of this site. */
let places: Map<string, string> | undefined;
const placeOf = (name: string): string | undefined => {
  const pages = () => [...componentPagesIn(uiTexts).map((page) => ({ ...page, path: `ui:${page.path}` })), ...componentPagesIn(texts)];
  return (places ??= new Map(pages().flatMap(({ path, names }) => names.map((each) => [each, path] as const)))).get(name);
};

/** Only load() uses this. The mark lets the bundler leave all texts out of what visitors download; tests/site.test.ts checks that. */
export const library = /* @__PURE__ */ createLibrary({
  site: "framework",
  texts,
  // The same files that `examples/index.ts` runs.
  examples: import.meta.glob<string>("./examples/*/*.ts", { query: "?raw", import: "default", eager: true }),
  movedTo: placeOf,
});
