import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

// What a form sends along for a field nobody sees is no text in it.
const FIELD = ":is(input:not([type=hidden]),textarea)";
const useFloatingCss = widgetCss("floating-label", [
  "[data-k-float]{--k-float:0}[data-k-float=up]{--k-float:1}",
  // Two rules, because a browser that does not know one of the names skips the whole of it.
  `[data-k-float]:has(${FIELD}:focus),[data-k-float]:has(${FIELD}:not(:placeholder-shown)){--k-float:1}`,
  `[data-k-float]:has(${FIELD}:autofill){--k-float:1}`,
  "@supports not selector(:has(*)){[data-k-float]{--k-float:1}}",
  "[data-k-float] ::placeholder{opacity:var(--k-float)}",
]);

/**
 * For a label that lies in its field and moves up when there is something to read. Put this on the box around both: the CSS variable
 * `--k-float` inside is 1 while the label has to be up, and 0 otherwise. So the exported page is right already, also when the browser
 * fills the field in before the script is there:
 *
 *   Element("div", { modifier: floatingLabel() }, () => {
 *     BasicFieldLabel(field, { modifier: Modifier.css({ translate: "0 calc(var(--k-float) * -20px)" }).transition("translate 200ms") });
 *     BasicTextField({ field, value, onValueChange, placeholder: " " });
 *   });
 *
 * The field needs a placeholder, at least " ", because that is how CSS finds out that it is empty. Other fields, such as a select,
 * have to say it themselves: `isUp`. Call it while composing.
 */
export const floatingLabel = (isUp = false): ModifierChain => {
  useFloatingCss();
  return Modifier.attr("data-k-float", isUp ? "up" : "");
};
