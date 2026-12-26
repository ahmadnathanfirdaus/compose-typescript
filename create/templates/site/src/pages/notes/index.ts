import { Link, key, type PageProps } from "compose-typescript";
import { BulletList, ListItem, Text, Typography } from "compose-typescript/ui";
import { listNotes } from "../../data/notes.ts";

/** Runs while building, and in the dev server. The result is in the HTML. */
export const load = async () => (await listNotes()).map(({ slug, title }) => ({ slug, title }));

export const meta = { title: "Notes", description: "All notes in one list." };

const NotesPage = ({ data }: PageProps<typeof load>) => {
  Text("Notes", { as: "h1", style: Typography.headline });
  BulletList(() => {
    for (const { slug, title } of data) key(slug, () => ListItem(() => Link({ href: `/notes/${slug}` }, () => Text(title))));
  });
};
export default NotesPage;
