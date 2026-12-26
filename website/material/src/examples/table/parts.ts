import { key } from "compose-typescript";
import {
  Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow,
} from "compose-typescript/material";

const DAYS = [
  { day: "3 May", lamps: [6, 5], radios: [4, 1] },
  { day: "7 June", lamps: [9, 9], radios: [2, 2] },
  { day: "5 July", lamps: [3, 2], radios: [5, 3] },
];
const NUMBER = { align: "end" } as const;

const Parts = () => {
  TableContainer({ elevation: 1, contentDescription: "What came in" }, () => {
    Table({ size: "small", caption: "What came in, and what works again" }, () => {
      TableHead(() => {
        TableRow(() => {
          TableCell("Day", { rowSpan: 2 });
          TableCell("Lamps", { colSpan: 2, scope: "colgroup", align: "center" });
          TableCell("Radios", { colSpan: 2, scope: "colgroup", align: "center" });
        });
        TableRow(() => {
          for (const group of ["lamps", "radios"]) key(group, () => {
            TableCell("Came", NUMBER);
            TableCell("Work", NUMBER);
          });
        });
      });
      TableBody(() => {
        for (const { day, lamps, radios } of DAYS) key(day, () => {
          TableRow({ hover: true }, () => {
            // It names its row for screen readers.
            TableCell(day, { as: "th", scope: "row" });
            [...lamps, ...radios].forEach((count, i) =>
              key(i, () => TableCell(count, NUMBER)),
            );
          });
        });
      });
      TableFooter(() => {
        TableRow(() => {
          TableCell("Together", { as: "th", scope: "row" });
          [18, 16, 11, 6].forEach((sum, i) => key(i, () => TableCell(sum, NUMBER)));
        });
      });
    });
  });
};
export default Parts;
