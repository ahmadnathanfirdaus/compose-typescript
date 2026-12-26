import { Modifier, notFound, redirect, type PageProps, type ServerLoadContext } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const rendering = "server";
export const streaming = true;
export const load = async ({ request }: ServerLoadContext) => {
  await new Promise((resolve) => setTimeout(resolve, 80));
  const how = new URL(request.url).searchParams.get("how");
  if (how === "missing") notFound();
  if (how === "away") redirect("/about");
  if (how === "broken") throw new Error("password of the database");
  return { text: "finally </script><b>here" };
};
export const Placeholder = () => Text("one-moment");
const SlowPage = ({ data }: PageProps<typeof load>) => Text(data.text, { as: "h1", modifier: Modifier.css({ "letter-spacing": "7px" }) });
export default SlowPage;
