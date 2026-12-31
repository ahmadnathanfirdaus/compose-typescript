import animation from "./animation.ts?raw";
import counter from "./counter.ts?raw";
import dialog from "./dialog.ts?raw";
import form from "./form.ts?raw";
import material from "./material.ts?raw";
import search from "./search.ts?raw";
import theme from "./theme.ts?raw";

export interface Starter { id: string; label: string; code: string }

/** The programs to start from. Each is a file of its own, so the type check and the tests read them too. */
export const STARTERS: Starter[] = [
  { id: "counter", label: "Counter", code: counter },
  { id: "form", label: "Form with rules", code: form },
  { id: "dialog", label: "Delete with a question", code: dialog },
  { id: "search", label: "List with search", code: search },
  { id: "theme", label: "Theme", code: theme },
  { id: "animation", label: "Animation", code: animation },
  { id: "material", label: "Compose Material", code: material },
];
