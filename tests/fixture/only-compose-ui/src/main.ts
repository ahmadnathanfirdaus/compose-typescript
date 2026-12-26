import { createApp } from "compose-typescript";
import { composeUiTheme } from "compose-typescript/ui";

export default createApp({ pages: import.meta.glob("./pages/**/*.ts"), theme: composeUiTheme() });
