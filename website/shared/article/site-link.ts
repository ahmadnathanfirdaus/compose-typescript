import { Element, Link, Modifier, type Content, type ModifierChain } from "compose-typescript";
import { addressOf, isOtherSite } from "../links.ts";

/** A link to a page of this site, of the other one ("ui:/components/button"), or to anywhere else. */
export const SiteLink = (p: { href: string; modifier?: ModifierChain; contentDescription?: string }, content: Content) => {
  if (!isOtherSite(p.href)) return Link(p, content);
  Element("a", { attrs: { href: addressOf(p.href), "aria-label": p.contentDescription }, modifier: Modifier.color("var(--k-link)").then(p.modifier) }, content);
};
