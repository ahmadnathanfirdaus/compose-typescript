import { publicUrl } from "compose-typescript";
import {
  Avatar, Badge, Stack, SvgIcon, Typography,
} from "compose-typescript/material";

const CALENDAR = "M7 2h2v2h6V2h2v2h3v17H4V4h3zM6 9v10h12V9z";

const Places = () => {
  Stack({ direction: "row", spacing: 4, wrap: true, alignItems: "center" }, () => {
    Badge(
      {
        variant: "dot",
        color: "secondary",
        contentDescription: "There is a new date",
      },
      () => SvgIcon(CALENDAR, { color: "action" }),
    );
    // A round thing has no corner, so the badge lies further inside.
    Badge(
      {
        variant: "dot",
        color: "success",
        overlap: "circular",
        anchorOrigin: { vertical: "bottom" },
        contentDescription: "Here today",
      },
      () =>
        Avatar(
          { contentDescription: "Ines Moreau", colors: { container: "#6a1b9a" } },
          () => Typography("IM"),
        ),
    );
    Badge(
      {
        badgeContent: "New",
        color: "primary",
        anchorOrigin: { horizontal: "start" },
      },
      () =>
        Avatar({
          contentDescription: "The toaster",
          src: publicUrl("/samples/things/toaster.svg"),
          variant: "rounded",
        }),
    );
  });
};
export default Places;
