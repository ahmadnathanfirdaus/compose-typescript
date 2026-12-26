import { Element } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export default () => {
  Text("Αθήνα");
  Element("em", { text: "slanted" });
  Element("p", { attrs: { hidden: true }, text: "not seen" });
};
