import { Text } from "compose-typescript";

export const Legend = (name: string) => Text(`the-legend-of-${name}`, { as: "figcaption" });
