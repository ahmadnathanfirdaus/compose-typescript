import { BasicDisclosure, widgetCss, Modifier, Element, Icon, type Content, type WithModifier, type TextStyle } from "../../framework.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";

export interface AccordionProps extends WithModifier {
  title: string;
  titleStyle?: TextStyle;
  /** Accordions in the same group open one at a time. */
  group?: string;
  initiallyOpen?: boolean;
}
const useChevronCss = widgetCss("chevron", ["details[open]>summary>[data-k-chevron]{rotate:180deg}[data-k-chevron]{transition:rotate .15s ease}"]);

/** Uses <details>, so it opens without JavaScript. */
export const Accordion = (p: AccordionProps, content: Content): void => {
  useChevronCss();
  BasicDisclosure({
    group: p.group, initiallyExpanded: p.initiallyOpen,
    modifier: Modifier.fillMaxWidth().css({ "border-bottom": `1px solid ${Colors.outline}` }).then(p.modifier),
    headerModifier: Modifier.css({ display: "flex", "justify-content": "space-between", "align-items": "center", gap: "16px" })
      .padding({ vertical: 18 }).hover((m) => m.color(Colors.primary)),
    header: () => {
      Text(p.title, { style: p.titleStyle ?? Typography.title });
      Icon("M6 9l6 6 6-6", { modifier: Modifier.attr("data-k-chevron", "") });
    },
  }, () => Element("div", { modifier: Modifier.padding({ bottom: 20 }) }, content));
};
