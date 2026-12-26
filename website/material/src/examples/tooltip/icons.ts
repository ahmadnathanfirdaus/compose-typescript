import {
  IconButton, Stack, SvgIcon, Tooltip,
} from "compose-typescript/material";

const HEART =
  "M12 21C6 16.500 2 13 2 8.500A5 5 0 0 1 12 6a5 5 0 0 1 10 2.500C22 13 18 16.500 12 21z";
const DELETE =
  "M6 19c0 1.100.9 2 2 2h8c1.100 0 2-.9 2-2V7H6v12zM19 4h-3.500l-1-1h-5l-1 1H5v2h14z";

const Icons = () => {
  Stack({ direction: "row", spacing: 1 }, () => {
    Tooltip({ title: "Remember it" }, () =>
      IconButton({ contentDescription: "Remember it", onClick: () => {} }, () =>
        SvgIcon(HEART),
      ),
    );
    Tooltip({ title: "Delete", arrow: true }, () =>
      IconButton({ contentDescription: "Delete", onClick: () => {} }, () =>
        SvgIcon(DELETE),
      ),
    );
  });
};
export default Icons;
