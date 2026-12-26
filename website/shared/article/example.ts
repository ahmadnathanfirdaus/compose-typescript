import { Element, Modifier, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Token } from "../content/highlight.ts";
import { LocalSite } from "../site.ts";
import { DocsColors, Type } from "../theme.ts";
import { Code, CodeHeader, codeFrame } from "./code-block.ts";

/** What runs, with its own font, so it looks like an app and not like part of the text. */
const Stage = (content: Content) => {
  Element("div", {
    attrs: { role: "group", "aria-label": "Live example" },
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 20 }).sm((m) => m.padding(24)).background(DocsColors.stage)
      .css({ isolation: "isolate", "border-bottom": `1px solid ${Colors.outline}`, "min-width": "0", position: "relative" }),
  }, content);
};

/** A live example with the file that runs right below it. */
export const LiveExample = (id: string, tokens: readonly Token[]) => {
  const Example = LocalSite.current.examples[id];
  Element("figure", { modifier: codeFrame.attr("data-example", id) }, () => {
    Stage(() => {
      if (Example) Example();
      else Text(`There is no example "${id}".`, { style: Type.ui });
    });
    CodeHeader(`${id}.ts`, tokens, `the source of ${id}`);
    Code(tokens, `Source of ${id}`);
  });
};
