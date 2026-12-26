import { redirect, type PageProps, type ServerLoadContext } from "compose-typescript";
import { Text } from "compose-typescript/ui";

export const rendering = "server";
const SECRET = "only-on-the-server";
export const load = ({ request, cookies, response }: ServerLoadContext) => {
  const name = cookies.get("name");
  if (!name) redirect("/sign-in?next=/account");
  cookies.set("seen", "yes; or no", { maxAgeSeconds: 60 });
  response.headers.set("X-Secret-Length", String(SECRET.length));
  return { name, tab: new URL(request.url).searchParams.get("tab") ?? "none" };
};
export const meta = ({ data }: PageProps<typeof load>) => ({ title: `Account of ${data.name}` });

const AccountPage = ({ data }: PageProps<typeof load>) => Text(`${data.name} on ${data.tab}`, { as: "h1" });
export default AccountPage;
