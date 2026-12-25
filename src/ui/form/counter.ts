import { LaunchedEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { Text } from "../text/text.ts";
import { hiddenText } from "./hidden-text.ts";

export interface CounterProps {
  used: number;
  max: number;
  /** e.g. (used, max) => `${max - used} characters left`, read aloud near the limit. The default is "90/100". */
  counterLabel?: (used: number, max: number) => string;
}

const PAUSE = 1000;
const isNear = (used: number, max: number) => max - used <= Math.max(10, Math.floor(max / 10));

/** How much has been typed. Near the limit it is also announced, once the person stops typing for a moment. */
export const Counter = ({ used, max, counterLabel }: CounterProps): void => {
  const announced = remember(() => mutableStateOf(""));
  const text = `${used}/${max}`;
  LaunchedEffect(used, max, async ({ signal }) => {
    if (!isNear(used, max)) return void (announced.value = "");
    await new Promise((done) => setTimeout(done, PAUSE));
    if (!signal.aborted) announced.value = counterLabel?.(used, max) ?? text;
  });
  Text(text, {
    fontSize: "0.875rem", color: used >= max ? Colors.error : Colors.muted,
    modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "margin-inline-start": "auto" }).attr("aria-hidden", "true"),
  });
  Element("span", { modifier: hiddenText, attrs: { role: "status" }, text: announced.value });
};
