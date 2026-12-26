import { BasicText, Link } from "compose-typescript";
import { theme } from "../theme.ts";

export const meta = { title: "Page not found" };

const NotFoundPage = () => {
  BasicText("Nothing here", { as: "h1", style: theme.text.title });
  Link({ href: "/" }, () => BasicText("Go to the packing list"));
};
export default NotFoundPage;
