import { Element } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { theme, ThemeScope } from "../theme.ts";

export default () => {
  Text("Title", { style: theme.text.title });
  Element("strong", { text: "Bold" });
  ThemeScope({ fonts: { text: (t) => t.fonts.title } }, () => Text("Also in the font of titles"));
};
