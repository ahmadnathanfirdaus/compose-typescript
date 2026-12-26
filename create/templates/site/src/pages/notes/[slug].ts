import { Link, notFound, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { Text, Typography } from "compose-typescript/ui";
import { findNote, listNotes } from "../../data/notes.ts";

/** The pages that this file stands for. */
export const staticPaths = async () => (await listNotes()).map(({ slug }) => ({ slug }));

export const load = async ({ params }: LoadContext) => (await findNote(params.slug)) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: data.title, description: data.text });

const NotePage = ({ data }: PageProps<typeof load>) => {
  Text(data.title, { as: "h1", style: Typography.headline });
  Text(data.text, { as: "p" });
  Link({ href: "/notes" }, () => Text("All notes"));
};
export default NotePage;
