import { notFound, rememberRoute, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { ArticlePage } from "../../article/article-page.ts";
import { articleOf, slugsIn } from "../../content/library.ts";

export const staticPaths = () => slugsIn("components").map((slug) => ({ slug }));

export const load = ({ params }: LoadContext) => articleOf(`/components/${params.slug}`) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: `${data.title} | compose-typescript`, description: data.description });

const ComponentsPage = ({ data }: PageProps<typeof load>) => ArticlePage(rememberRoute().path, data);
export default ComponentsPage;
