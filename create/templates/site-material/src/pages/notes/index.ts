import { Modifier, key, type PageProps } from "compose-typescript";
import { List, ListItem, ListItemButton, ListItemText, Paper, Typography } from "compose-typescript/material";
import { listNotes } from "../../data/notes.ts";

/** Runs while building, and in the dev server. The result is in the HTML. */
export const load = async () => (await listNotes()).map(({ slug, title }) => ({ slug, title }));

export const meta = { title: "Notes", description: "All notes in one list." };

const NotesPage = ({ data }: PageProps<typeof load>) => {
  Typography("Notes", { variant: "h4", as: "h1" });
  Paper({ modifier: Modifier.fillMaxWidth() }, () => {
    List(() => {
      for (const { slug, title } of data) key(slug, () => {
        ListItem({ disablePadding: true }, () => ListItemButton({ href: `/notes/${slug}` }, () => ListItemText(title)));
      });
    });
  });
};
export default NotesPage;
