/** Read aloud, or the name of something that is not on the screen. `target` is null for the top of the tree. */
export interface TreeLabels {
  /** Of the field for a new name. */
  rename: (name: string) => string;
  loading: string;
  loaded: (name: string, count: number) => string;
  failed: (name: string) => string;
  /** After Ctrl+X, e.g. "Report cut. Go to a folder and press Ctrl+V." */
  cut: (names: readonly string[]) => string;
  moved: (names: readonly string[], target: string | null) => string;
}
