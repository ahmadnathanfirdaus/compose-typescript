import { notFound, rememberRoute, type LoadContext, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { ArticlePage } from "../../../../shared/article/article-page.ts";
import { library } from "../../library.ts";
import { titled } from "../../site.ts";

export const staticPaths = () => library.slugsIn("guide").map((slug) => ({ slug }));

export const load = ({ params }: LoadContext) => library.articleOf(`/guide/${params.slug}`) ?? notFound();

export const meta: PageMetaBuilder<typeof load> = ({ data }) => ({ title: titled(data.title), description: data.description, type: "article" });

const GuidePage = ({ data }: PageProps<typeof load>) => ArticlePage(rememberRoute().path, data);
export default GuidePage;
