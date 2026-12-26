import { notFound, type PageProps, type ServerLoadContext } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const rendering = "server";
export const cacheControl = "public, s-maxage=60";
export async function load({ params, response }: ServerLoadContext) {
  if (params.slug === "gone") notFound();
  if (params.slug === "broken") throw new Error("password of the database");
  if (params.slug === "closed") response.status = 410;
  await new Promise((resolve) => setTimeout(resolve, Number(params.slug.split("-")[1] ?? 0)));
  return { title: `News ${params.slug}` };
}
const NewsPage = ({ data, params }: PageProps<typeof load>) => {
  if (params.slug === "crash") throw new Error("crashed while composing");
  Text(data.title, { as: "h1" });
};
export default NewsPage;
