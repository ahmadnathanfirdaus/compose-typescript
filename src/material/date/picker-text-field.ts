import { Element, Modifier, widgetCss } from "../../framework.ts";
import { BasicPickerInput, type PickerFieldBehavior, type PickerFieldScope } from "../../date/index.ts";
import { IconButton } from "../button/icon-button.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import type { Look } from "../look/customize.ts";
import type { FieldColors, FieldDefaults, FieldParts } from "../text-field/index.ts";
import { FieldFrame, type FrameProps } from "../text-field/field-frame.ts";
import { inputPadding } from "../text-field/field-look.ts";
import { Typography } from "../typography/typography.ts";

/** What a theme can say about the field of a picker. `openPickerButton` is the button at its end. */
export interface PickerFieldDefaults extends Look<FieldColors, FieldParts | "openPickerButton">, FieldDefaults {}

/** What the fields of all pickers are told besides their value. */
export interface PickerFieldOptions extends Omit<FrameProps, keyof PickerFieldBehavior | "parts" | "label">, PickerFieldDefaults, PickerFieldBehavior {
  /** Its name. It lies in the field, and moves up when there is something to read. */
  label: string;
}

export const CALENDAR = "M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 10v10h14V10zM12.5 13h4.5v4.5h-4.5z";
export const CLOCK = "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM11 7h1.5v5.2l4.4 2.6-.8 1.3L11 13z";

const NATIVE = ":is(input[type=date],input[type=time],input[type=datetime-local]):is([value=\"\"],:not([value]))";
// Without a script the browser draws "mm/dd/yyyy" into an empty field, so the label has to be above it. With one that is about to go
// away again, and nothing should jump.
const useNativeCss = widgetCss("material-picker-field", [
  `@media (scripting:enabled){[data-m-control][data-k-float=""]:has(${NATIVE}:not(:focus)){--k-float:0}[data-m-control] ${NATIVE}:not(:focus){color:transparent}}`,
  // Its own button would be next to the place of ours.
  "@media (scripting:enabled){[data-m-control] input::-webkit-calendar-picker-indicator{display:none}}",
]);

/** Internal: the field, which looks like a TextField, with a button that opens the picker. */
export const PickerTextField = (p: PickerFieldOptions, field: PickerFieldScope, icon: string): void => {
  useNativeCss();
  const { endAdornment: own, parts = {} } = p;
  const { openPickerButton, ...others } = parts;
  // Fields of a browser are as wide as their text, and this one would change its width with the script.
  const usual = p.fullWidth ? Modifier : Modifier.width(246);
  FieldFrame({
    ...p, modifier: usual.overrideWith(p.modifier), parts: others, error: p.error || field.problem,
    endAdornment: () => {
      if (typeof own === "string") Typography(own);
      else own?.();
      IconButton({ ...field.button, edge: "end", modifier: field.button.modifier.then(openPickerButton) }, () => SvgIcon(icon));
    },
  }, field.enabled, false, ({ field: ids, modifier, around }) => {
    Element("div", { modifier: modifier.then(Modifier.ref(field.anchor)) }, () => around(() => {
      BasicPickerInput({
        field: ids,
        modifier: Modifier.css({
          ...inputPadding(p, { hasStart: p.startAdornment !== undefined, hasEnd: true }), "background-color": "transparent", border: "0", margin: "0", height: "auto", "min-height": "1.4375em", "box-sizing": "content-box", flex: "1 1 auto", width: "100%",
          "min-width": "0", font: "inherit",
        }).overrideWith(others.input),
      });
    }));
  });
};
