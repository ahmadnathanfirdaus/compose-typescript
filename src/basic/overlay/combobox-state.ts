import { compositionLocalOf } from "../../runtime/composition-local.ts";
import { mutableStateOf } from "../../runtime/state.ts";

/**
 * The focus stays in the text field while the arrow keys walk through a list. The highlighted option is known by the
 * id of its element, so any content can be in between, such as headings.
 */
export class ComboboxState {
  /** The id of the highlighted option, null while the text itself is active. */
  readonly active = mutableStateOf<string | null>(null);

  constructor(readonly listId: string) {}

  private get options(): HTMLElement[] {
    const list = document.getElementById(this.listId);
    return list ? [...list.querySelectorAll<HTMLElement>("[role=option]:not([aria-disabled=true])")] : [];
  }

  reset(): void {
    this.active.value = null;
  }

  /** Past the last option comes the text field, and then the first option again. */
  move(step: 1 | -1): void {
    const { options } = this;
    const stops = options.length + 1;
    const at = options.findIndex((option) => option.id === this.active.value);
    const next = options[((at + 1 + step + stops) % stops) - 1];
    this.active.value = next?.id ?? null;
    next?.scrollIntoView({ block: "nearest" });
  }

  /** A letter found it, also far down in a long list. */
  highlight(id: string): void {
    this.active.value = id;
    this.options.find((option) => option.id === id)?.scrollIntoView({ block: "nearest" });
  }

  /** Same as a click on the highlighted option. false when there is none, or when it is gone. */
  choose(): boolean {
    const option = this.options.find((o) => o.id === this.active.value);
    option?.click();
    return Boolean(option);
  }
}

/** For options drawn by the app, inside SearchBar. */
export const LocalCombobox = compositionLocalOf<ComboboxState>(() => {
  throw new Error("SearchSuggestion and SearchSuggestionList only work inside the content of a SearchBar.");
});
