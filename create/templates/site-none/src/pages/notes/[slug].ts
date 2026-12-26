import { BasicText, Link, notFound, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { findNote, listNotes } from "../../data/notes.ts";
import { theme } from "../../theme.ts";

/** The pages that this file stands for. */
export const staticPaths = async () => (await listNotes()).map(({ slug }) => ({ slug }));

export const load = async ({ params }: LoadContext) => (await findNote(params.slug)) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: data.title, description: data.text });

const NotePage = ({ data }: PageProps<typeof load>) => {
  BasicText(data.title, { as: "h1", style: theme.text.title });
  BasicText(data.text, { as: "p" });
  Link({ href: "/notes" }, () => BasicText("All notes"));
};
export default NotePage;
