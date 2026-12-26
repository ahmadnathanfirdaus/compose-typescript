import { Arrangement, Column, Modifier } from "compose-typescript";
import { Breadcrumbs } from "compose-typescript/ui";

const Shop = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(16),
      horizontalAlignment: "stretch",
    },
    () => {
      Breadcrumbs({
        items: [
          { label: "Start", href: "/" },
          { label: "Components", href: "/components" },
          { label: "Breadcrumbs" },
        ],
      });
      // Three steps at most: the ones in the middle go behind a button.
      Breadcrumbs({
        label: "A longer way",
        maxItems: 3,
        items: [
          { label: "Start", href: "/" },
          { label: "Guide", href: "/guide/getting-started" },
          { label: "Relief", href: "/guide/relief" },
          { label: "All pages", href: "/contents" },
          { label: "This one" },
        ],
      });
    },
  );
};
export default Shop;
