import { notFound, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { Link, Typography } from "compose-typescript/material";
import { findNote, listNotes } from "../../data/notes.ts";

/** The pages that this file stands for. */
export const staticPaths = async () => (await listNotes()).map(({ slug }) => ({ slug }));

export const load = async ({ params }: LoadContext) => (await findNote(params.slug)) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: data.title, description: data.text });

const NotePage = ({ data }: PageProps<typeof load>) => {
  Typography(data.title, { variant: "h4", as: "h1" });
  Typography(data.text);
  Link({ href: "/notes" }, () => Typography("All notes"));
};
export default NotePage;
