import { Image, Link, mutableStateOf, publicUrl, remember, type PageProps } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const SECRET = "server-only-token";
export const load = async ({ locale }: { locale: string }) => ({ greeting: `Hello ${locale} ${SECRET.length}` });
export const meta = { title: "Fixture" };

const HomePage = ({ data }: PageProps<typeof load>) => {
  const count = remember(() => mutableStateOf(0));
  Text(data.greeting, { as: "h1" });
  Image({ src: publicUrl("/logo.svg"), contentDescription: "" });
  Link({ href: "/about" }, () => Text("About"));
  Button({ onClick: () => count.value++ }, () => Text(`Click ${count.value}`));
};
export default HomePage;
