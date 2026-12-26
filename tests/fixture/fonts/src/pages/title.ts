import { Element, Text } from "compose-typescript";
import { theme, ThemeScope } from "../theme.ts";

export default () => {
  Text("Title", { style: theme.text.title });
  Element("strong", { text: "Bold" });
  ThemeScope({ fonts: { text: (t) => t.fonts.title } }, () => Text("Also in the font of titles"));
};
