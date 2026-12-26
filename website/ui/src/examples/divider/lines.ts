import { Column, Modifier, Row } from "compose-typescript";
import { HorizontalDivider, Text, VerticalDivider } from "compose-typescript/ui";

const Lines = () => {
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" }, () => {
    Text("The ferry leaves at nine.", { modifier: Modifier.padding(12) });
    HorizontalDivider();
    Row({ modifier: Modifier.height(48), verticalAlignment: "stretch" }, () => {
      Text("Harbor", { modifier: Modifier.padding(12) });
      VerticalDivider();
      Text("Island", { modifier: Modifier.padding(12) });
    });
  });
};
export default Lines;
