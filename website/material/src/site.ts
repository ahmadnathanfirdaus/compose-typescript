import { Button } from "compose-typescript/material";
import type { Site } from "../../shared/site.ts";
import { examples } from "./examples/index.ts";
import { MaterialPage } from "./layout/material-page.ts";
import { SECTIONS } from "./navigation.ts";

export const SITE: Site = {
  id: "material", sections: SECTIONS, examples, Page: MaterialPage,
  SmallButton: (p, content) => Button({ size: "small", color: "inherit", ...p }, content),
};

export const titled = (title: string): string => `${title} | Compose Material for compose-typescript`;
