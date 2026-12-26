import { BasicText, Column, Link, Modifier, key, type PageProps } from "compose-typescript";
import { listNotes } from "../../data/notes.ts";
import { theme } from "../../theme.ts";

/** Runs while building, and in the dev server. The result is in the HTML. */
export const load = async () => (await listNotes()).map(({ slug, title }) => ({ slug, title }));

export const meta = { title: "Notes", description: "All notes in one list." };

const { colors, space, text } = theme;
const row = Modifier.padding({ vertical: space.m }).css({ display: "block", "border-bottom": `1px solid ${colors.line}` });

const NotesPage = ({ data }: PageProps<typeof load>) => {
  BasicText("Notes", { as: "h1", style: text.title });
  Column({ as: "ul", horizontalAlignment: "stretch" }, () => {
    for (const { slug, title } of data) key(slug, () => {
      Column({ as: "li", horizontalAlignment: "stretch" }, () => Link({ href: `/notes/${slug}`, modifier: row }, () => BasicText(title)));
    });
  });
};
export default NotesPage;
