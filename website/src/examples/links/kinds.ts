import { Arrangement, Column, Link } from "compose-typescript";
import { Text } from "compose-typescript/ui";

const Links = () => {
  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Link({ href: "/docs/pages" }, () => Text("Another page of this site"));
    Link({ href: "#Link" }, () => Text("Another place on this page"));
    Link({ href: "https://vite.dev", newTab: true }, () =>
      Text("Another site, in a new tab"),
    );
  });
};
export default Links;
