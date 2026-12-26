import { BasicTextCounter, Modifier, type BasicTextCounterProps } from "../../framework.ts";
import { Colors, Typography } from "../theme/theme.ts";
import type { FieldLook } from "./field-look.ts";

export interface CounterProps extends Pick<BasicTextCounterProps, "used" | "max" | "counterLabel" | "modifier">, Pick<FieldLook, "colors"> {}

const digits = Modifier.css({ "font-variant-numeric": "tabular-nums", "margin-inline-start": "auto", "flex-shrink": "0" });

/** How much has been typed, in red at the limit. */
export const Counter = ({ used, max, counterLabel, colors = {}, modifier }: CounterProps): void => {
  const color = used >= max ? colors.error ?? Colors.error : colors.message ?? Colors.muted;
  BasicTextCounter({ used, max, counterLabel, style: Typography.bodySmall, color, modifier: digits.overrideWith(modifier) });
};
