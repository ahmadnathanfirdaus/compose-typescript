import { createApp } from "compose-typescript";

export default createApp({ pages: import.meta.glob("./pages/**/*.ts") });
