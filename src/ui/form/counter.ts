import { BasicTextCounter, type BasicTextCounterProps } from "../../basic/text/basic-text-counter.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";

export type CounterProps = Pick<BasicTextCounterProps, "used" | "max" | "counterLabel">;

const digits = Modifier.css({ "font-variant-numeric": "tabular-nums", "margin-inline-start": "auto" });

/** How much has been typed, in red at the limit. */
export const Counter = ({ used, max, counterLabel }: CounterProps): void => {
  BasicTextCounter({
    used, max, counterLabel, breakWords: true, style: { fontSize: "0.875rem" }, color: used >= max ? Colors.error : Colors.muted, modifier: digits,
  });
};
