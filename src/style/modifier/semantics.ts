import { PlacementModifier } from "./placement.ts";

export interface SemanticsProps {
  label?: string;
  /** Extra explanation, read after the label. */
  description?: string;
  /** The state in words, e.g. "3 of 5 stars". */
  stateDescription?: string;
  /** Any ARIA role. */
  role?: string;
  /** true means level 2. Prefer Text with as: "h2". */
  heading?: boolean | 1 | 2 | 3 | 4 | 5 | 6;
  /** Announce changes of the content. "assertive" interrupts, so keep it for errors. */
  liveRegion?: "polite" | "assertive";
  selected?: boolean;
  checked?: boolean | "mixed";
  disabled?: boolean;
  expanded?: boolean;
  /** Hide from assistive technology. Never on something that can get focus. */
  hidden?: boolean;
  invalid?: boolean;
  progress?: { value?: number; min?: number; max?: number };
  /**
   * Ids of buttons that act on this element. Browsers have no custom actions like Compose, so every action
   * needs a real button; this only links them, where the browser supports aria-actions.
   */
  actions?: string[];
}

const SELECTED = new Set(["tab", "option", "row", "gridcell", "treeitem"]);
const CHECKED = new Set(["radio", "checkbox", "switch", "menuitemradio", "menuitemcheckbox"]);
/** ARIA has one attribute per role for "this one is chosen". */
export const selectedAttribute = (role?: string): string => {
  if (!role) return "aria-current";
  return SELECTED.has(role) ? "aria-selected" : CHECKED.has(role) ? "aria-checked" : role === "button" ? "aria-pressed" : "aria-current";
};

// ARIA states are the words "true" and "false"; a boolean false would remove the attribute.
const word = (v?: boolean | string) => (v === undefined ? undefined : String(v));

const toAria = (p: SemanticsProps) => {
  const role = p.role ?? (p.heading ? "heading" : p.progress && "progressbar");
  return {
    role,
    "aria-label": p.label,
    "aria-level": role === "heading" ? (typeof p.heading === "number" ? p.heading : 2) : undefined,
    // valuetext is only allowed on roles that have a value.
    "aria-valuetext": p.progress && p.stateDescription,
    "aria-description": [!p.progress && p.stateDescription, p.description].filter(Boolean).join(". ") || undefined,
    "aria-live": p.liveRegion,
    ...(p.selected !== undefined && { [selectedAttribute(role)]: word(p.selected) }),
    ...(p.checked !== undefined && { "aria-checked": word(p.checked) }),
    "aria-disabled": word(p.disabled),
    "aria-expanded": word(p.expanded),
    "aria-hidden": word(p.hidden),
    "aria-invalid": word(p.invalid),
    "aria-valuenow": p.progress?.value,
    "aria-valuemin": p.progress && (p.progress.min ?? 0),
    "aria-valuemax": p.progress && (p.progress.max ?? 1),
    "aria-actions": p.actions?.join(" "),
  };
};

/** Names for people using assistive technology, for tests, and for links. */
export class SemanticsModifier extends PlacementModifier {
  id(v: string) { return this.attr("id", v); }
  testTag(v: string) { return this.attr("data-testid", v); }
  /** A label, or everything assistive technology should know: semantics({ role: "img", label: "Rating" }). */
  semantics(v: string | SemanticsProps) { return this.attrs(toAria(typeof v === "string" ? { label: v } : v)); }
}
