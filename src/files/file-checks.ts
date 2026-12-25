export interface FileLimits {
  maxBytes?: number;
  /** As in `<input accept>`: "image/*,.pdf" or ["image/*", ".pdf"]. Everything is accepted without it. */
  accept?: string | readonly string[];
}
export type FileProblem = "type" | "size";

/** Types that browsers often leave empty, so "image/*" would refuse a photo straight from a phone. */
const TYPES_BY_EXTENSION: Record<string, string> = {
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
  mkv: "video/x-matroska",
};

const typeOf = (file: { name: string; type: string }): string => {
  // A recording says "video/webm;codecs=vp9"; only the first part matters here.
  const type = file.type.split(";")[0].trim().toLowerCase();
  return type || (TYPES_BY_EXTENSION[file.name.split(".").pop()!.toLowerCase()] ?? "");
};

/**
 * The same rules as `<input accept>`. That attribute only filters what the picker shows: dropped and pasted
 * files, and people who choose "all files", still need this check. The server has to look at the content itself.
 */
export const matchesAccept = (file: { name: string; type: string }, accept: string | readonly string[]): boolean => {
  const rules = (typeof accept === "string" ? accept.split(",") : accept).map((rule) => rule.trim().toLowerCase()).filter(Boolean);
  if (!rules.length) return true;
  const type = typeOf(file);
  const name = file.name.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule === "*" || rule === "*/*") return true;
    return rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : type === rule;
  });
};

/** What is wrong with a file, or null. The type comes first, because a smaller file would not help then. */
export const checkFile = (file: { name: string; type: string; size: number }, { maxBytes, accept }: FileLimits): FileProblem | null => {
  if (accept !== undefined && !matchesAccept(file, accept)) return "type";
  return maxBytes !== undefined && file.size > maxBytes ? "size" : null;
};
