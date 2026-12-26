import { Element, Text } from "compose-typescript";

export default () => {
  Text("Αθήνα");
  Element("em", { text: "slanted" });
  Element("p", { attrs: { hidden: true }, text: "not seen" });
};
