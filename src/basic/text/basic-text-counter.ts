import { LaunchedEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { BasicText, type BasicTextProps } from "./basic-text.ts";
import { visuallyHidden } from "../../foundation/announcement.ts";

export interface BasicTextCounterProps extends BasicTextProps {
  used: number;
  max: number;
  /** e.g. (used, max) => `${max - used} characters left`, read aloud near the limit. The default is "90/100". */
  counterLabel?: (used: number, max: number) => string;
}

const PAUSE = 1000;
const isNear = (used: number, max: number) => max - used <= Math.max(10, Math.floor(max / 10));

/** How much has been typed. Near the limit it is also announced, once the person stops typing for a moment. */
export const BasicTextCounter = ({ used, max, counterLabel, ...look }: BasicTextCounterProps): void => {
  const announced = remember(() => mutableStateOf(""));
  const text = `${used}/${max}`;
  LaunchedEffect(used, max, async ({ signal }) => {
    if (!isNear(used, max)) return void (announced.value = "");
    await new Promise((done) => setTimeout(done, PAUSE));
    if (!signal.aborted) announced.value = counterLabel?.(used, max) ?? text;
  });
  BasicText(text, { ...look, modifier: (look.modifier ?? Modifier).attr("aria-hidden", "true") });
  Element("span", { modifier: visuallyHidden, attrs: { role: "status" }, text: announced.value });
};
