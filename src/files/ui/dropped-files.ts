import { matchesAccept } from "../file-checks.ts";
import { checkFiles, isHiddenFile, type PickedFiles, type PickLimits } from "./picked-files.ts";

export const hasFiles = (data: DataTransfer | null): boolean => [...(data?.types ?? [])].includes("Files");

/**
 * While dragging, browsers only tell the types, and not always those. So this is only true when nothing in there can
 * be right. Rules by extension cannot be checked before the drop.
 */
export const isSurelyRefused = (data: DataTransfer, accept: PickLimits["accept"]): boolean => {
  const items = [...(data.items ?? [])].filter((item) => item.kind === "file");
  const rules = (typeof accept === "string" ? accept.split(",") : accept ?? []).map((rule) => rule.trim());
  if (!items.length || !rules.length || rules.some((rule) => rule.startsWith("."))) return false;
  return items.every((item) => item.type !== "" && !matchesAccept({ name: "", type: item.type }, rules));
};

const fileOf = (entry: FileSystemFileEntry): Promise<File> => new Promise((resolve, reject) => entry.file(resolve, reject));

const childrenOf = async (folder: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> => {
  const reader = folder.createReader();
  const all: FileSystemEntry[] = [];
  for (;;) {
    // Browsers give at most a hundred at a time.
    const some = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (!some.length) return all;
    all.push(...some);
  }
};

const filesIn = async (entry: FileSystemEntry): Promise<File[]> => {
  if (entry.isFile) {
    const file = await fileOf(entry as FileSystemFileEntry);
    if (isHiddenFile(file)) return [];
    // Same as for a folder chosen with the picker.
    Object.defineProperty(file, "webkitRelativePath", { value: entry.fullPath.replace(/^\//, ""), configurable: true });
    return [file];
  }
  const files: File[] = [];
  for (const child of await childrenOf(entry as FileSystemDirectoryEntry)) files.push(...(await filesIn(child)));
  return files;
};

/** Call it directly in the drop event: afterwards the browser empties `data`. */
export const readDrop = async (data: DataTransfer, limits: PickLimits & { folder?: boolean }): Promise<PickedFiles> => {
  const dropped = [...(data.items ?? [])].filter((item) => item.kind === "file")
    .map((item) => ({ entry: item.webkitGetAsEntry?.() ?? null, file: item.getAsFile() }));
  if (!dropped.some(({ entry }) => entry?.isDirectory)) {
    return checkFiles(dropped.length ? dropped.flatMap(({ file }) => file ?? []) : data.files, limits);
  }
  const files: File[] = [];
  const folders: File[] = [];
  for (const { entry, file } of dropped) {
    if (!entry?.isDirectory) files.push(...(file ? [file] : []));
    else if (limits.folder) files.push(...(await filesIn(entry)));
    else folders.push(file ?? new File([], entry.name));
  }
  const picked = checkFiles(files, limits);
  return { ...picked, rejected: [...picked.rejected, ...folders.map((file) => ({ file, reason: "folder" as const }))] };
};
