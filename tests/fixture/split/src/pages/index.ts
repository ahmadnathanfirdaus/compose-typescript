import { lazyComposable, mutableStateOf, remember, type LoadContext, type PageProps } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

export const load = ({ locale }: LoadContext) => ({ greeting: `Hello ${locale}` });
export const meta = { title: "Home" };

const Chart = lazyComposable(() => import("../parts/chart.ts"), { placeholder: (p) => Text(`Loading ${p.label}`) });

const HomePage = ({ data }: PageProps<typeof load>) => {
  const count = remember(() => mutableStateOf(0));
  Text(data.greeting, { as: "h1" });
  Button({ onClick: () => count.value++ }, () => Text(`Click ${count.value}`));
  Chart({ label: "sales" });
};
export default HomePage;
