import { Breadcrumbs, Stack } from "compose-typescript/material";

const Path = () => {
  Stack({ spacing: 3 }, () => {
    Breadcrumbs({
      items: [
        { label: "Compose Material", href: "/" },
        { label: "Components", href: "/components" },
        { label: "Breadcrumbs" },
      ],
    });
    // More than four steps, so those in the middle go behind a button.
    Breadcrumbs({
      contentDescription: "A longer way", maxItems: 4, itemsAfterCollapse: 2,
      separator: "\u203a", structuredData: false,
      items: [
        { label: "Start", href: "/" },
        { label: "Getting started", href: "/guide/getting-started" },
        { label: "Theme", href: "/guide/theme" },
        { label: "All components", href: "/components" },
        { label: "Button", href: "/components/button" },
        { label: "Variants" },
      ],
    });
  });
};
export default Path;
