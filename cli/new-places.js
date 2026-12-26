import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const LIST = join(dirname(fileURLToPath(import.meta.url)), "moved-names.json");

/** What was in an entry of 0.1 and is in another one now: `{ entry: Map(name -> new entry) }`. */
export const readNewPlaces = () => new Map(Object.entries(JSON.parse(readFileSync(LIST, "utf8")))
  .map(([from, places]) => [from, new Map(Object.entries(places).flatMap(([to, names]) => names.map((name) => [name, to])))]));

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
