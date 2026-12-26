import { Element, Link, Modifier, key, type PageProps } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { PageColumn } from "../../article/article-page.ts";
import { textLink } from "../../article/inline.ts";
import { componentPages, sources } from "../../content/library.ts";
import { ALL_PAGES } from "../../navigation.ts";
import { MONO, Type, Width } from "../../theme/theme.ts";

const labelOf = (path: string): string => ALL_PAGES.find((page) => page.path === path)?.label ?? path;

/** The first sentence of the comment, which says what a component is. */
const summaryOf = (doc: string): string => (/^(.+?[.:])(?:\s|$)/s.exec(doc)?.[1] ?? doc).replace(/\s+/g, " ").replace(/:$/, ".");

export const load = () => componentPages().map(({ path, names }) => ({
  path, label: labelOf(path),
  components: names.map((name) => ({ name, summary: summaryOf(sources.api.find((entry) => entry.name === name)?.doc ?? "") })),
}));

export const meta = { title: "All components | compose-typescript", description: "Every component of compose-typescript by what it is for, with a link to its options and examples." };

const AllComponentsPage = ({ data }: PageProps<typeof load>) => {
  PageColumn({ title: "All components", description: "By what they are for. Each page has live examples with their source, and the options as the types describe them." }, () => {
    for (const group of data) key(group.path, () => {
      Element("section", { modifier: Modifier.fillMaxWidth().widthIn({ max: Width.figure }).padding({ bottom: 40 }) }, () => {
        Element("h2", { modifier: Modifier.css({ "font-size": "1.25rem", "font-weight": "700", "font-family": Type.part.fontFamily }).padding({ bottom: 8 }) }, () => {
          Link({ href: group.path, modifier: textLink }, () => Text(group.label));
        });
        Element("ul", {}, () => {
          for (const { name, summary } of group.components) key(name, () => {
            Element("li", { modifier: Modifier.css({ "border-top": `1px solid ${Colors.outline}`, display: "grid", gap: "0 20px" }).padding({ vertical: 8 }).md((m) => m.css({ "grid-template-columns": "15rem minmax(0, 1fr)" })) }, () => {
              Link({ href: `${group.path}#${name}`, modifier: Modifier.css({ "text-decoration": "none", "overflow-wrap": "anywhere" }).hover((m) => m.css({ "text-decoration": "underline" })) }, () => Text(name, { fontFamily: MONO, fontSize: "0.875rem" }));
              if (summary) Text(summary, { style: Type.ui, color: Colors.muted });
            });
          });
        });
      });
    });
  });
};
export default AllComponentsPage;
