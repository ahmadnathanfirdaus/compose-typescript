import { notFound, rememberRoute, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { ArticlePage } from "../../../shared/article/article-page.ts";
import { library } from "../../library.ts";

export const staticPaths = () => library.slugsIn("docs").map((slug) => ({ slug }));

export const load = ({ params }: LoadContext) => library.articleOf(`/docs/${params.slug}`) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: `${data.title} | compose-typescript`, description: data.description, type: "article" });

const DocsPage = ({ data }: PageProps<typeof load>) => ArticlePage(rememberRoute().path, data);
export default DocsPage;
