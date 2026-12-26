import { Button } from "compose-typescript/ui";
import { PlainPage } from "../article/article-page.ts";
import type { Site } from "../site.ts";

/** What the site of the framework and that of Compose UI have in common. */
export const plainParts: Pick<Site, "Page" | "SmallButton"> = {
  Page: PlainPage,
  SmallButton: (p, content) => Button({ variant: "text", size: "small", ...p }, content),
};
