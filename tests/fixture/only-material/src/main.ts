import { createApp } from "compose-typescript";
import { materialBreakpoints, materialTheme } from "compose-typescript/material";

export default createApp({ pages: import.meta.glob("./pages/**/*.ts"), theme: materialTheme({ density: "compact" }), breakpoints: materialBreakpoints });
