import {
  Modifier, remember, rememberDataTableState, type DataColumn,
} from "compose-typescript";
import { Colors, DataGrid, Typography } from "compose-typescript/material";

interface Part {
  name: string;
  shelf: string;
  count: number;
  note: string;
}
const PARTS: Part[] = [
  { name: "Plug", shelf: "Electric", count: 14, note: "Some have a switch." },
  { name: "Bulb, small", shelf: "Electric", count: 3, note: "Only warm white." },
  { name: "Cable, 2 m", shelf: "Electric", count: 9, note: "White is ordered." },
  { name: "Button", shelf: "Clothes", count: 120, note: "In the round tin." },
  { name: "Zip", shelf: "Clothes", count: 11, note: "From 10 to 60 cm." },
];

const few = Modifier.color(Colors.errorText);

const Groups = () => {
  const state = rememberDataTableState({ initialGroupBy: "shelf" });
  const columns = remember((): DataColumn<Part>[] => [
    { id: "name", header: "Part", value: (part) => part.name },
    { id: "shelf", header: "Shelf", value: (part) => part.shelf, groupable: true },
    {
      id: "count", header: "Left", align: "end", value: (part) => part.count,
      footer: (parts) => parts.reduce((sum, part) => sum + part.count, 0),
      cellModifier: (part) => (part.count < 5 ? few : undefined),
    },
  ]);
  DataGrid({
    caption: "Spare parts", rows: PARTS, rowKey: (part) => part.name,
    columns, state,
    rowDetails: (part) => Typography(part.note, { variant: "body2" }),
  });
};
export default Groups;
