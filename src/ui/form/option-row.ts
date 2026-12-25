import { useForcedColors } from "../../style/forced-colors.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { touchSize } from "../overlay/touch-size.ts";

export interface OptionRowProps extends WithModifier {
  id: string;
  /** Highlighted with the arrow keys. */
  active: boolean;
  selected?: boolean;
  enabled?: boolean;
  onClick: () => void;
}

const row = Modifier.css({ display: "flex", "align-items": "center", gap: "10px", cursor: "pointer" })
  .heightIn({ min: touchSize(40) }).padding({ horizontal: 12, vertical: 8 }).borderRadius(Shapes.small);

/** One option of a list that belongs to a text field. It never gets the focus itself. */
export const OptionRow = (p: OptionRowProps, content: Content): void => {
  const enabled = p.enabled !== false;
  useForcedColors();
  Element("div", {
    modifier: row.background(p.active ? Colors.primaryContainer : "transparent")
      // Its background alone is too close to that of the others to show where the keyboard is.
      .css(p.active ? { outline: `2px solid ${Colors.primary}`, "outline-offset": "-2px" } : {})
      .css(enabled ? {} : { opacity: "0.5", cursor: "not-allowed" })
      .hover((m) => (enabled && !p.active ? m.background(Colors.surfaceVariant) : m)).then(p.modifier),
    attrs: { role: "option", id: p.id, "aria-selected": String(p.selected ?? p.active), "aria-disabled": enabled ? null : "true" },
    on: { click: () => { if (enabled) p.onClick(); } },
  }, content);
};
