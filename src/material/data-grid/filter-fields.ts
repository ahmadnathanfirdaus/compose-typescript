import { Element, key, Modifier, mutableStateOf, remember, type DataColumn, type NumberRange } from "../../framework.ts";
import { Autocomplete } from "../autocomplete/index.ts";
import { FormLabel } from "../form/index.ts";
import { Select } from "../select/index.ts";
import { TextField } from "../text-field/index.ts";
import type { DataGridLabels } from "./grid-words.ts";

const parseNumber = (text: string): number | undefined => {
  const number = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(number) ? number : undefined;
};
/** Keeps what is typed, such as "1.", for as long as it means the number that is used. */
const Limit = (label: string, value: number | undefined, onChange: (value: number | undefined) => void): void => {
  const typed = remember(() => mutableStateOf(""));
  TextField({
    label, size: "small", inputMode: "decimal", modifier: Modifier.css({ flex: "1 1 0", "min-width": "0" }), value: parseNumber(typed.value) === value ? typed.value : String(value ?? ""),
    onValueChange: (text) => { typed.value = text; onChange(parseNumber(text)); },
  });
};

interface FilterFieldProps<T> {
  column: DataColumn<T>;
  labels: DataGridLabels;
  value: unknown;
  onChange: (value: unknown) => void;
}
/** Internal: the field that belongs to the kind of filter of a column. */
export const FilterField = <T>({ column, labels, value, onChange }: FilterFieldProps<T>): void => {
  const { header: label, filter } = column;
  const shared = { label, size: "small", fullWidth: true } as const;
  if (filter?.type === "text") return TextField({ ...shared, value: (value as string | undefined) ?? "", onValueChange: onChange });
  if (filter?.type === "boolean") {
    const options = [{ value: "", label: labels.any }, { value: "true", label: filter.yes ?? labels.yes }, { value: "false", label: filter.no ?? labels.no }];
    return Select({ ...shared, options, placeholder: labels.any, value: value === undefined ? "" : String(value), onValueChange: (text) => onChange(text ? text === "true" : undefined) });
  }
  if (filter?.type === "choice") {
    return Autocomplete({ ...shared, multiple: true, options: filter.options, optionId: (o) => o.value, optionLabel: (o) => o.label, value: (value as readonly string[] | undefined) ?? [], onValueChange: (ids) => onChange(ids) });
  }
  Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", gap: "8px" }).attrs({ role: "group", "aria-label": label }) }, () => {
    FormLabel(label, { textStyle: { fontSize: "0.75rem" }, modifier: Modifier.attr("aria-hidden", "true") });
    if (filter?.type === "custom") return filter.content(value, onChange);
    const range = (value as NumberRange | undefined) ?? {};
    Element("div", { modifier: Modifier.css({ display: "flex", gap: "8px" }) }, () => {
      for (const side of ["min", "max"] as const) key(side, () => Limit(side === "min" ? labels.minimum : labels.maximum, range[side], (number) => onChange({ ...range, [side]: number })));
    });
  });
};
