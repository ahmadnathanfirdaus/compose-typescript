import { Link } from "compose-typescript";
import { Text, Typography } from "compose-typescript/ui";

export const meta = { title: "Page not found" };

const NotFoundPage = () => {
  Text("Page not found", { as: "h1", style: Typography.headline });
  Link({ href: "/" }, () => Text("Go to the first page"));
};
export default NotFoundPage;
