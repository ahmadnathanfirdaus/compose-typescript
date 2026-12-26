import { readValues, type ThemeSource } from "./theme-data.ts";
import { tokenValue, type TokenValues } from "./token-value.ts";

const VARIABLE = /var\((--[\w-]+)\)/g;

/** A variable cannot be made from itself, so what changes is written out with its value from before, for one mode. */
const writtenOut = (css: string, side: 0 | 1, before: TokenValues, changed: TokenValues): string =>
  css.replace(VARIABLE, (whole, name: string) => {
    const old = changed.has(name) && before.get(name)?.css;
    return old ? writtenOut(typeof old === "string" ? old : old[side], side, before, changed) : whole;
  });

/** Works out the values for people who asked for more contrast. */
export const contrastValuesOf = ({ name, tokens, values, moreContrast }: ThemeSource): TokenValues => {
  const given = new Map(moreContrast.flatMap((from) => [...readValues(name, from, tokens)]));
  return new Map([...given].map(([variable, { css }]) => {
    const [light, dark] = typeof css === "string" ? [css, css] : css;
    return [variable, tokenValue(writtenOut(light, 0, values, given), writtenOut(dark, 1, values, given))];
  }));
};
