/** Names a kind of thing that can be dragged, together with the type of its data. */
export interface DragKind<T> {
  readonly name: string;
  /** Never set. It only carries the type. */
  readonly data?: T;
}
export type DataOf<K> = K extends DragKind<infer T> ? T : never;

/**
 * Create it once, outside of composables, and use it on both sides:
 *
 *   const PhotoDrag = dragKind<Photo>("photo");
 */
export const dragKind = <T>(name: string): DragKind<T> => ({ name });

/** Files from another window or from the desktop. FileDropZone also checks types and sizes and accepts folders. */
export const DroppedFiles = dragKind<File[]>("files");
/** Links from another window or from the address bar. */
export const DroppedLinks = dragKind<string[]>("links");
/** Selected text from this or another window. */
export const DroppedText = dragKind<string>("text");

export type OutsideKind = typeof DroppedFiles | typeof DroppedLinks | typeof DroppedText;

/** What a drag from outside may be read as, the most specific first. The data itself is only known after the drop. */
export const outsideKindsOf = (data: DataTransfer | null): OutsideKind[] => {
  const types = new Set(data?.types ?? []);
  return [
    ...(types.has("Files") ? [DroppedFiles] : []), ...(types.has("text/uri-list") ? [DroppedLinks] : []), ...(types.has("text/plain") ? [DroppedText] : []),
  ];
};

/** Only works inside the drop event. */
export const readOutside = (kind: OutsideKind, data: DataTransfer): File[] | string[] | string => {
  if (kind === DroppedFiles) return [...data.files];
  if (kind === DroppedText) return data.getData("text/plain");
  // Lines that start with # are comments in this format.
  return data.getData("text/uri-list").split(/\r?\n/).filter((line) => line && !line.startsWith("#"));
};
