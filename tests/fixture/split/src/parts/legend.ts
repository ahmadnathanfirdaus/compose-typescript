import { Text } from "compose-typescript/ui";

export const Legend = (name: string) => Text(`the-legend-of-${name}`, { as: "figcaption" });
