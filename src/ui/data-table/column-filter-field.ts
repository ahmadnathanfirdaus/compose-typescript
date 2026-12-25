import { key } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Typography } from "../../style/theme.ts";
import { ChipGroup } from "../content/chip-group.ts";
import { FilterChip } from "../content/chip.ts";
import { Select } from "../form/choice.ts";
import { TextField } from "../form/text-field.ts";
import { Column, Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";
import type { DataTableLabels } from "./data-table-labels.ts";
import type { DataColumn, NumberRange } from "./types.ts";

export interface ColumnFilterFieldProps<T> {
  column: DataColumn<T>;
  labels: DataTableLabels;
  value: unknown;
  onChange: (value: unknown) => void;
}
/** The field that belongs to the kind of filter. */
export const ColumnFilterField = <T>({ column, labels, value, onChange }: ColumnFilterFieldProps<T>): void => {
  const { header, filter } = column;
  if (!filter) return;
  if (filter.type === "text") return TextField({ label: header, value: (value as string | undefined) ?? "", onValueChange: onChange });
  if (filter.type === "boolean") {
    return Select({
      label: header, value: value === undefined ? "" : String(value), onValueChange: (text) => onChange(text ? text === "true" : undefined),
      options: [{ value: "", label: labels.any }, { value: "true", label: filter.yes ?? labels.yes }, { value: "false", label: filter.no ?? labels.no }],
    });
  }
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Text(header, { style: Typography.label });
    if (filter.type === "custom") return filter.content(value, onChange);
    if (filter.type === "choice") {
      const chosen = (value as readonly string[] | undefined) ?? [];
      return ChipGroup({ label: header }, () => {
        for (const option of filter.options) {
          const isChosen = chosen.includes(option.value);
          key(option.value, () => FilterChip({
            label: option.label, selected: isChosen, onClick: () => onChange(isChosen ? chosen.filter((v) => v !== option.value) : [...chosen, option.value]),
          }));
        }
      });
    }
    const range = (value as NumberRange | undefined) ?? {};
    Row({ modifier: Modifier.fillMaxWidth().semantics({ role: "group", label: header }), horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      for (const side of ["min", "max"] as const) {
        key(side, () => NumberField(side === "min" ? labels.minimum : labels.maximum, range[side], (number) => onChange({ ...range, [side]: number })));
      }
    });
  });
};

export const parseNumber = (text: string): number | undefined => {
  const number = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(number) ? number : undefined;
};

/** Keeps what is typed, such as "1.", for as long as it means the number that is used. */
const NumberField = (label: string, value: number | undefined, onChange: (value: number | undefined) => void): void => {
  const typed = remember(() => mutableStateOf(""));
  TextField({
    label, hideLabel: true, placeholder: label, inputMode: "decimal", modifier: Modifier.css({ flex: "1 1 0", "min-width": "0" }),
    value: parseNumber(typed.value) === value ? typed.value : String(value ?? ""),
    onValueChange: (text) => {
      typed.value = text;
      onChange(parseNumber(text));
    },
  });
};
