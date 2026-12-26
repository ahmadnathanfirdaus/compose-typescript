import { BasicButton, BasicText, mutableStateOf, remember, rememberLocale, type PageMetaBuilder } from "compose-typescript";
import { getString, stringResource } from "../texts/home/strings.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: getString(locale, "hello", "title") });

const Greeting = () => {
  const locale = rememberLocale();
  const said = remember(() => mutableStateOf(""));
  BasicText(stringResource("hello", "Ana"), { as: "h1" });
  BasicButton({ onClick: () => (said.value = getString(locale, "pressed")) }, () => BasicText("OK"));
  BasicText(said.value, { as: "output" });
};
export default Greeting;
