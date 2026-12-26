import { key, publicUrl } from "compose-typescript";
import {
  Card, CardActionArea, CardContent, CardMedia, Stack, Typography,
} from "compose-typescript/material";

const KINDS = [
  { picture: "lamp", name: "Lamps", what: "Cables, switches, and plugs" },
  { picture: "clock", name: "Clocks", what: "With hands, or with numbers" },
];

const Pressed = () => {
  Stack({ direction: { xs: "column", sm: "row" }, spacing: 2 }, () => {
    for (const { picture, name, what } of KINDS) key(name, () => {
      Card({ variant: "outlined" }, () => {
        // All of it is one link.
        CardActionArea({ href: "/components" }, () => {
          CardMedia({
            image: publicUrl(`/samples/things/${picture}.svg`),
            contentDescription: "",
            height: 120,
          });
          CardContent(() => {
            Typography(name, { variant: "h6", as: "div" });
            Typography(what, { variant: "body2", color: "textSecondary", as: "div" });
          });
        });
      });
    });
  });
};
export default Pressed;
