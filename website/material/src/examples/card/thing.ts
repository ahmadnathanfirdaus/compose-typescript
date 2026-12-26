import { Modifier, publicUrl } from "compose-typescript";
import {
  Avatar, Button, Card, CardActions, CardContent, CardHeader, CardMedia,
  Typography,
} from "compose-typescript/material";

const Thing = () => {
  Card({ as: "article", modifier: Modifier.widthIn({ max: 360 }) }, () => {
    CardHeader({
      avatar: () =>
        Avatar({ contentDescription: "", colors: { container: "#37474f" } }, () =>
          Typography("NB"),
        ),
      title: "Nils Berg",
      subheader: "Comes at 11",
    });
    CardMedia({
      image: publicUrl("/samples/things/radio.svg"),
      contentDescription: "A portable radio with a handle and two dials",
      height: 180,
    });
    CardContent(() => {
      Typography("A radio from 1974", {
        variant: "h5",
        as: "h2",
        gutterBottom: true,
      });
      Typography("It has no sound on the left. The other side is loud.", {
        variant: "body2",
        color: "textSecondary",
      });
    });
    CardActions(() => {
      Button({ size: "small", onClick: () => {} }, () => Typography("I can help"));
      Button({ size: "small", onClick: () => {} }, () => Typography("Ask Nils"));
    });
  });
};
export default Thing;
