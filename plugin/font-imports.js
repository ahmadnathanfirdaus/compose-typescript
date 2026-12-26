import { readFile } from "node:fs/promises";
import { readFontFile } from "./font-file.js";

const FONT = /\.(?:woff2?|ttf|otf)\?font$/;

/**
 * `import inter from "./inter.woff2?font"` gives the address of the file together with its weights and sizes, for defineTheme().
 * The sizes are read here and not in the browser, because the page has to have them before the font is there.
 */
export const fontImports = () => ({
  name: "compose-typescript:fonts",
  enforce: "pre", // Vite would answer with the address alone
  async load(id) {
    if (!FONT.test(id)) return null;
    const file = id.slice(0, -"?font".length);
    this.addWatchFile(file);
    let about;
    try {
      about = readFontFile(await readFile(file));
    } catch (error) {
      this.error(`Could not read the font ${file}: ${error.message}.`);
    }
    // As a file of its own, however small: only then can a page ask for it before it needs it.
    return `import src from ${JSON.stringify(`${file}?url&no-inline`)};\nexport default { src, ...${JSON.stringify(about)} };`;
  },
});
