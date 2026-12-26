import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCES = join(dirname(fileURLToPath(import.meta.url)), "../src/");
const MOVED = /\/\*\* @deprecated Import it from "([^"]+)"\. \*\/ (?:type )?(\w+)/g;

/** The entries themselves say what moved, so there is no second list. The result is `{ entry: Map(name -> new entry) }`. */
export const readNewPlaces = () => {
  const places = new Map();
  const read = (entry, file) => {
    let code;
    try {
      code = readFileSync(SOURCES + file, "utf8");
    } catch {
      return; // a folder that is no entry
    }
    const moved = new Map([...code.matchAll(MOVED)].map(([, to, name]) => [name, to]));
    if (moved.size) places.set(entry, moved);
  };
  read("compose-typescript", "index.ts");
  for (const { name } of readdirSync(SOURCES, { withFileTypes: true }).filter((f) => f.isDirectory())) read(`compose-typescript/${name}`, `${name}/index.ts`);
  return places;
};

const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const COLORS = [
  "background", "surface", "surfaceVariant", "onSurface", "muted", "outline", "primary", "onPrimary", "secondary", "onSecondary", "error", "success",
  "primaryContainer", "onPrimaryContainer", "secondaryContainer", "onSecondaryContainer", "onError", "errorContainer", "onErrorContainer", "onSuccess",
  "successContainer", "onSuccessContainer", "surfaceContainer", "surfaceContainerHigh", "outlineVariant", "controlOutline", "inverseSurface",
  "onInverseSurface", "scrim",
];
/** The CSS variables of 0.1, for style sheets that read them. */
export const VARIABLES = new Map([
  ...COLORS.map((name) => [`--k-${kebab(name)}`, `--ui-colors-${name}`]),
  ...["extraSmall", "small", "medium", "large", "extraLarge"].map((name) => [`--k-shape-${kebab(name)}`, `--ui-corners-${name}`]),
  ...["fast", "medium", "slow", "standard", "emphasized"].map((name) => [`--k-motion-${name}`, `--ui-motion-${name}`]),
  ...["body", "heading"].map((name) => [`--k-font-${name}`, `--ui-fonts-${name}`]),
]);
