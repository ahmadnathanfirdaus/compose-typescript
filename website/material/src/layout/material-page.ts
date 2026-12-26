import { Column, Element, Modifier, Row, type Content, type ModifierChain } from "compose-typescript";
import { AppBar } from "compose-typescript/material";
import { FoldedOutline, type PageColumnProps } from "../../../shared/article/article-page.ts";
import { Outline } from "../../../shared/article/outline.ts";
import { Text } from "../../../shared/text.ts";
import { Type, Width } from "../../../shared/theme.ts";
import { Band } from "../theme.ts";

/** Room at the sides, the same for the title and for what is below it. */
export const gutters: ModifierChain = Modifier.padding({ horizontal: 16 }).sm((m) => m.padding({ horizontal: 24 })).lg((m) => m.padding({ horizontal: 40 }));

/** The app bar goes on in here, so a page begins with one large bar. It scrolls away, and the bar itself stays. */
export const TitleBand = (content: Content, modifier?: ModifierChain) => {
  AppBar({ as: "div", position: "static", elevation: 0, colors: { container: Band.container, content: Band.content }, modifier: gutters.then(modifier) }, content);
};

export const MaterialPage = ({ title, description, outline = [] }: PageColumnProps, content: Content) => {
  Element("article", { modifier: Modifier.css({ "min-width": "0" }) }, () => {
    TitleBand(() => {
      Text(title, { as: "h1", style: Type.page, modifier: Modifier.widthIn({ max: Width.figure }).css({ "text-wrap": "balance" }) });
      Text(description, { as: "p", style: Type.lead, color: Band.quiet, modifier: Modifier.widthIn({ max: Width.measure }).padding({ top: 8 }).css({ "text-wrap": "pretty" }) });
    }, Modifier.padding({ top: 24, bottom: 32 }).md((m) => m.padding({ top: 32, bottom: 40 })));
    Row({ modifier: gutters.css({ gap: "40px" }) }, () => {
      Column({ modifier: Modifier.weight(1).padding({ top: 32, bottom: 72 }).css({ "min-width": "0" }), horizontalAlignment: "stretch" }, () => {
        if (outline.length > 1) FoldedOutline({ outline, modifier: Modifier.lg((m) => m.css({ display: "none" })) });
        content();
      });
      if (outline.length > 1) Element("div", { modifier: Modifier.width(Width.outline).css({ display: "none", "flex-shrink": "0" }).lg((m) => m.css({ display: "block" })) }, () => Outline(outline));
    });
  });
};
