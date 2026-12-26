import { Link } from "compose-typescript";
import { RichText, Text } from "compose-typescript/ui";

const Paragraph = () => {
  RichText(() => {
    Text("Mixed text is one paragraph with parts: ");
    Text("strong", { as: "strong", fontWeight: 700 });
    Text(", ");
    Text("emphasis", { as: "em", fontStyle: "italic" });
    Text(", and a ");
    Link({ href: "/components/list" }, () => Text("link to another page"));
    Text(".");
  });
};
export default Paragraph;
