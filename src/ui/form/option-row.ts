import { Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { useForcedColors } from "../../building-blocks/index.ts";
import { Colors, Shapes, Sizes } from "../theme/theme.ts";

export interface OptionRowProps extends WithModifier {
  id: string;
  /** Highlighted with the arrow keys. */
  active: boolean;
  selected?: boolean;
  /** Behind a chosen one, and behind the highlighted one. */
  selectedColor?: string;
  activeColor?: string;
  enabled?: boolean;
  onClick: () => void;
}

const row = Modifier.css({ display: "flex", "align-items": "center", gap: "10px", cursor: "pointer" })
  .heightIn({ min: `max(${Sizes.control} - 4px, ${Sizes.touch})` }).padding({ horizontal: 10, vertical: 6 }).borderRadius(Shapes.small);

/** One option of a list that belongs to a text field. It never gets the focus itself. */
export const OptionRow = (p: OptionRowProps, content: Content): void => {
  const enabled = p.enabled !== false;
  useForcedColors();
  Element("div", {
    modifier: row.background(p.selected ? p.selectedColor ?? Colors.selected : p.active ? p.activeColor ?? Colors.surfaceVariant : "transparent")
      // The same ring as around everything else, because this is where the keyboard is.
      .css(p.active ? { outline: `2px solid ${Colors.onSurface}`, "outline-offset": "-2px" } : {})
      .css(enabled ? {} : { opacity: "0.5", cursor: "not-allowed" })
      .hover((m) => (enabled && !p.active && !p.selected ? m.background(Colors.surfaceVariant) : m)).overrideWith(p.modifier),
    attrs: { role: "option", id: p.id, "aria-selected": String(p.selected ?? p.active), "aria-disabled": enabled ? null : "true" },
    on: { click: () => { if (enabled) p.onClick(); } },
  }, content);
};
