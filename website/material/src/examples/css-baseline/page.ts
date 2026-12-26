import { Element } from "compose-typescript";
import { CssBaseline } from "compose-typescript/material";

const Page = () => {
  // Once, in the layout. This page has it already, so nothing changes here.
  CssBaseline();
  // Plain elements take the font and the color of the theme.
  Element("p", {}, () => {
    Element("span", { text: "The hall opens at 10. " });
    Element("strong", { text: "Bring your own cup." });
  });
};
export default Page;
