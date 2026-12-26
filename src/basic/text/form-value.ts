import { Element } from "../../foundation/element.ts";

/** A value that is sent along with the form around it, for something that is not a field itself, such as a calendar. */
export const FormValue = (name: string | undefined, value: string | null): void => {
  if (name) Element("input", { attrs: { type: "hidden", name, value: value ?? "" } });
};
