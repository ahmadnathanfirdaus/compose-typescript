import { Modifier } from "../../style/modifier.ts";

/** Only for screen readers. */
export const hiddenText = Modifier.position("absolute").size(1).margin(-1).padding(0)
  .css({ overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap", border: "0" });
