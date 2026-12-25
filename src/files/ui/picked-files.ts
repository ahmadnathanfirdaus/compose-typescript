import { checkFile, type FileLimits, type FileProblem } from "../file-checks.ts";

export interface PickLimits extends FileLimits {
  /** Whatever comes after this many good files is rejected with "count". */
  maxFiles?: number;
}
/** "folder" means a folder was dropped where only files are accepted. */
export type PickProblem = FileProblem | "count" | "folder";

export interface RejectedFile {
  file: File;
  reason: PickProblem;
}
export interface PickedFiles {
  files: File[];
  /** Tell the person about these, otherwise their files disappear without a word. */
  rejected: RejectedFile[];
}

/** Separates the files that can be used from those that cannot, in the order they came. */
export const checkFiles = (files: Iterable<File>, limits: PickLimits = {}): PickedFiles => {
  const picked: PickedFiles = { files: [], rejected: [] };
  for (const file of files) {
    const reason = checkFile(file, limits) ?? (picked.files.length >= (limits.maxFiles ?? Infinity) ? "count" : null);
    if (reason) picked.rejected.push({ file, reason });
    else picked.files.push(file);
  }
  return picked;
};

export const acceptAttribute = (accept: FileLimits["accept"]): string => (typeof accept === "string" || !accept ? accept ?? "" : accept.join(","));

/** ".DS_Store" and the like. Nobody chose those, they only happen to be in the folder. */
export const isHiddenFile = (file: File): boolean => file.name.startsWith(".") || file.name === "Thumbs.db";
