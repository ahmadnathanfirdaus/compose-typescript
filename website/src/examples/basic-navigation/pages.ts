import {
  BasicPage, BasicPagination, BasicText, Element, Modifier, key, mutableStateOf,
  pageSlots, remember,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const place = Modifier.size(40).css({ "text-align": "center" }).borderRadius(6)
  .selected((m) => m.background(Colors.primaryContainer))
  .disabled((m) => m.alpha(0.4));

const Pages = () => {
  const page = remember(() => mutableStateOf(4));
  BasicPagination({
    label: "Pages", page: page.value, pageCount: 12,
    onPageChange: (next) => (page.value = next),
  }, () => {
    BasicPage({ to: "previous", label: "Previous page", modifier: place }, () => {
      BasicText("‹");
    });
    pageSlots(page.value, 12, 0).forEach((slot, i) => {
      key(slot === "gap" ? `gap ${i}` : slot, () => {
        if (slot === "gap") {
          Element("li", { attrs: { "aria-hidden": "true" }, text: "…" });
        } else {
          BasicPage({ to: slot, label: `Page ${slot}`, modifier: place }, () => {
            BasicText(String(slot));
          });
        }
      });
    });
    BasicPage({ to: "next", label: "Next page", modifier: place }, () => {
      BasicText("›");
    });
  });
};

export default Pages;
