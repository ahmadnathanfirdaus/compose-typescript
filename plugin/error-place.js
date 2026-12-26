import { readFileSync } from "node:fs";
import { findSourceMap } from "node:module";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

const FRAME = /(?:\(|at (?:async )?)((?:file:\/\/)?\/?[^()\s][^()]*?):(\d+):(\d+)\)?$/;
const toPath = (address) => (address.startsWith("file://") ? fileURLToPath(address) : address).replaceAll("\\", "/");

/** An error can wrap the one that says what is wrong. */
const innermost = (error) => {
  while (error?.name === "DownloadError" && error.cause) error = error.cause;
  return error;
};

/**
 * The first line of the app's own code that led to an error, as "src/pages/about.ts:2:10" with the text of that line.
 * Null when the error did not come through the app.
 */
const findPlace = (error, root) => {
  for (const line of String(error?.stack ?? "").split("\n")) {
    const [, address, row, column] = FRAME.exec(line.trim()) ?? [];
    if (!address) continue;
    let place = { file: toPath(address), line: Number(row), column: Number(column) };
    const entry = findSourceMap(place.file)?.findEntry(place.line - 1, place.column - 1);
    if (entry?.originalSource) place = { file: toPath(entry.originalSource), line: entry.originalLine + 1, column: entry.originalColumn + 1 };
    if (!place.file.startsWith(`${root}/`) || place.file.includes("/node_modules/")) continue;
    try {
      const code = readFileSync(place.file, "utf8").split("\n")[place.line - 1];
      return { name: `${relative(root, place.file)}:${place.line}:${place.column}`, line: place.line, code };
    } catch {
      // Made up by a tool, so there is nothing to show.
    }
  }
  return null;
};

/** What went wrong and where, for people who read the output of a build. */
export const describeError = (error, root) => {
  const cause = innermost(error);
  const place = findPlace(cause, root.replaceAll("\\", "/").replace(/\/$/, ""));
  return `${cause?.message ?? cause}${place ? `\n  at ${place.name}\n  ${place.line} | ${place.code.trim()}` : ""}`;
};
