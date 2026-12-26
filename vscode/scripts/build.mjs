/** Bundles the extension into one file, for VS Code on the desktop and in the browser. `--watch` builds again after every change. */
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { context } from "esbuild";

const root = resolve(import.meta.dirname, "..");
const outfile = resolve(root, "dist/extension.js");
const isWatching = process.argv.includes("--watch");

const build = await context({
  entryPoints: [resolve(root, "src/extension.ts")], outfile, bundle: true, minify: true, format: "cjs", target: "es2023",
  // Neither Node nor the DOM: anything that is missing in one of the two versions of VS Code would fail here.
  platform: "neutral", mainFields: ["module", "main"], external: ["vscode"], metafile: true, logLevel: "warning",
  plugins: [{
    name: "no-magic-string",
    // The rules for names are in the same file as the transformation, which is never run here.
    setup: ({ onResolve, onLoad }) => {
      onResolve({ filter: /^magic-string$/ }, () => ({ path: "magic-string", namespace: "left-out" }));
      onLoad({ filter: /.*/, namespace: "left-out" }, () => ({ contents: "export default class {}" }));
    },
  }],
});
if (isWatching) await build.watch();
else {
  const { metafile } = await build.rebuild();
  await build.dispose();
  const [output] = Object.values(metafile.outputs);
  const largest = Object.entries(output.inputs).sort(([, a], [, b]) => b.bytesInOutput - a.bytesInOutput).slice(0, 4);
  console.log(`${(statSync(outfile).size / 1024).toFixed(0)} KB, ${(gzipSync(readFileSync(outfile)).length / 1024).toFixed(0)} KB packed.`);
  if (process.argv.includes("--why")) for (const [file, { bytesInOutput }] of largest) console.log(`  ${(bytesInOutput / 1024).toFixed(0).padStart(4)} KB  ${file}`);
}
