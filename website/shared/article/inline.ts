import { Element, Modifier, key, type ModifierChain } from "compose-typescript";
import { Text } from "../text.ts";
import type { Inline } from "../content/blocks.ts";
import { DocsColors, MONO } from "../theme.ts";
import { SiteLink } from "./site-link.ts";

const code: ModifierChain = Modifier.css({ "font-family": MONO, "font-size": "0.85em", "overflow-wrap": "var(--code-wrap, anywhere)", "box-decoration-break": "clone", "-webkit-box-decoration-break": "clone" })
  .background(DocsColors.soft).borderRadius(4).padding({ horizontal: "0.3em", vertical: "0.1em" });

export const InlineCode = (text: string, modifier?: ModifierChain) => Element("code", { modifier: code.then(modifier), text });

/** Lines under links are part of how text shows that something is a link, not only its color. */
export const textLink: ModifierChain = Modifier.css({
  "text-decoration-line": "underline", "text-decoration-thickness": "1px", "text-underline-offset": "0.18em", "text-decoration-color": `color-mix(in oklab, ${DocsColors.accent} 45%, transparent)`,
}).hover((m) => m.css({ "text-decoration-color": DocsColors.accent }));

/** The parts of one line of text. */
export const InlineText = (content: readonly Inline[]) => {
  content.forEach((part, i) => key(i, () => {
    if (typeof part === "string") Text(part);
    else if (part.kind === "code") InlineCode(part.text);
    else if (part.kind === "strong") Text(part.text, { as: "strong", fontWeight: 700 });
    else SiteLink({ href: part.href, modifier: textLink }, () => (part.isCode ? InlineCode(part.text, Modifier.color("inherit")) : Text(part.text)));
  }));
};
