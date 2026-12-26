import { key, mix, Modifier, Element, type Content, type WithModifier } from "../../framework.ts";
import { Colors, Shapes, Sizes } from "../theme/theme.ts";

export interface MediaSelectOption {
  value: string;
  label: string;
}
export interface MediaSelectProps extends WithModifier {
  label: string;
  value: string;
  options: readonly MediaSelectOption[];
  onChange: (value: string) => void;
}
/**
 * A menu that looks like its icon or text. The list itself is the native one: it works with every keyboard and screen
 * reader, fits phones, and also opens in full screen.
 */
export const MediaSelect = (p: MediaSelectProps, face: Content): void => {
  Element("span", {
    modifier: Modifier.css({ position: "relative", display: "inline-flex", "align-items": "center", "justify-content": "center", "flex-shrink": "0" })
      .widthIn({ min: Sizes.row }).height(Sizes.row).borderRadius(Shapes.small).hover((m) => m.background(mix("currentColor", 14, "transparent"))).overrideWith(p.modifier),
    attrs: { "data-k-media-select": "" },
  }, () => {
    Element("span", { modifier: Modifier.css({ display: "contents" }), attrs: { "aria-hidden": "true" } }, face);
    Element("select", {
      value: p.value,
      // Invisible but on top, so the face below is what people see and this is what they press.
      modifier: Modifier.css({ position: "absolute", inset: "0", appearance: "none", border: "0", cursor: "pointer", opacity: "0", "font-size": "1rem" })
        .fillMaxSize(),
      attrs: { "aria-label": p.label },
      on: { change: (e) => p.onChange(e.currentTarget.value) },
    }, () => {
      for (const o of p.options) {
        key(o.value, () => Element("option", { text: o.label, modifier: Modifier.color(Colors.onSurface).background(Colors.surfaceRaised), attrs: { value: o.value } }));
      }
    });
  });
};
