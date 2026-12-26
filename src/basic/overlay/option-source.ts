import type { Content } from "../../runtime/composer.ts";

export type OptionId = string | number;

/** One option of a SearchableSelect or a MultiSelect. For other objects, see `optionId` and `optionLabel`. */
export interface SearchableOption<Id extends OptionId = OptionId> {
  /** Unique, while two options may have the same label. It is what the app keeps and what a form sends. */
  id: Id;
  label: string;
  /** A second line that tells options apart. */
  description?: string;
  icon?: Content;
  enabled?: boolean;
  /** Options with the same group are listed together, below its name. */
  group?: string;
}

/** How to read options that are objects of the app. Without these, they are a SearchableOption. */
export interface OptionReaders<T, Id extends OptionId> {
  /** What the app keeps and what a form sends. Unique among the options. */
  optionId?: (option: T) => Id;
  /** What people read. */
  optionLabel?: (option: T) => string;
  /** A second line that tells options apart. */
  optionDescription?: (option: T) => string | undefined;
  /** Drawn before the label. */
  optionIcon?: (option: T) => Content | undefined;
  /** false for an option that cannot be chosen. */
  optionEnabled?: (option: T) => boolean;
  /** Options with the same group are listed together, below its name. */
  optionGroup?: (option: T) => string | undefined;
  /** What typing looks through. By default the label and the description. */
  optionSearchText?: (option: T) => string;
}
/** Objects of the app need at least these two. */
export type OwnOptionReaders<T, Id extends OptionId> = OptionReaders<T, Id> & Required<Pick<OptionReaders<T, Id>, "optionId" | "optionLabel">>;

/** Where the options come from. */
export interface OptionSource<T> {
  /** What there is to choose from. */
  options: readonly T[];
  /** Which options fit what was typed. "contains" looks for every word, "none" leaves it to a server. */
  filter?: "contains" | "none" | ((option: T, query: string) => boolean);
  /** What was typed, also "" when the list opens. rememberRemoteOptions() does everything that a server needs. */
  onQueryChange?: (query: string) => void;
  /** More options are on the way, and the list says so. */
  loading?: boolean;
  /** Called when the end of the list comes near. Leave it out once everything is there. */
  onLoadMore?: () => void;
  /** The options could not be loaded. */
  failed?: boolean;
  onRetry?: () => void;
}

export type Reader<T, Id extends OptionId> = Required<OptionReaders<T, Id>>;

export const readerOf = <T, Id extends OptionId>(p: OptionReaders<T, Id>): Reader<T, Id> => {
  const plain = (option: T) => option as unknown as SearchableOption<Id>;
  // Objects of the app can have a field with one of these names that means something else.
  const isPlain = !p.optionId;
  const optionLabel = p.optionLabel ?? ((o) => plain(o).label);
  const optionDescription = p.optionDescription ?? ((o) => (isPlain ? plain(o).description : undefined));
  return {
    optionId: p.optionId ?? ((o) => plain(o).id), optionLabel, optionDescription,
    optionIcon: p.optionIcon ?? ((o) => (isPlain ? plain(o).icon : undefined)),
    optionEnabled: p.optionEnabled ?? ((o) => !isPlain || plain(o).enabled !== false),
    optionGroup: p.optionGroup ?? ((o) => (isPlain ? plain(o).group : undefined)),
    optionSearchText: p.optionSearchText ?? ((o) => `${optionLabel(o)} ${optionDescription(o) ?? ""}`),
  };
};
