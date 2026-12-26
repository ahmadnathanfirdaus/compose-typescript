import { mutableStateOf, remember } from "compose-typescript";
import { Pagination, Stack, Typography } from "compose-typescript/material";

const Pages = () => {
  const page = remember(() => mutableStateOf(4));
  const all = {
    page: page.value, count: 12,
    onPageChange: (next: number) => { page.value = next; },
  };
  Stack({ spacing: 2 }, () => {
    Typography(`Page ${page.value} of 12`);
    Pagination({ ...all, contentDescription: "Repairs" });
    Pagination({
      ...all, contentDescription: "Repairs, outlined",
      variant: "outlined", shape: "rounded", color: "primary",
    });
    Pagination({
      ...all, contentDescription: "Repairs, small", size: "small",
      showFirstButton: true, showLastButton: true, siblingCount: 0,
    });
  });
};
export default Pages;
