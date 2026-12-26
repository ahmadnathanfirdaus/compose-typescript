import { Modifier, Row, type WithModifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { theme } from "./theme.ts";

export interface PriceTagProps extends WithModifier {
  amount: number;
}

/** What something costs. */
export const PriceTag = ({ amount, modifier = Modifier }: PriceTagProps) => {
  Row({ modifier: Modifier.border(1, theme.colors.line).then(modifier) }, () => {
    Text(`Rp ${amount}`, { color: theme.colors.ink });
  });
};
