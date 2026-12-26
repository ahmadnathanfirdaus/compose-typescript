import { createApp } from "compose-typescript";
import { theme } from "./theme.ts";

export default createApp({ pages: import.meta.glob("./pages/*.ts"), theme, globalStyles: { h2: { fontFamily: theme.fonts.title } } });
