import { Image, key, publicUrl } from "compose-typescript";
import { ImageList, ImageListItem } from "compose-typescript/material";

const PICTURES = [
  { src: "/samples/hills.jpg", alt: "Hills at sunset", cols: 2, rows: 2 },
  { src: "/samples/things/umbrella.svg", alt: "An umbrella in the rain" },
  { src: "/samples/things/mixer.svg", alt: "A hand mixer in a bowl" },
  { src: "/samples/things/clock.svg", alt: "A wall clock" },
  { src: "/samples/things/lamp.svg", alt: "A desk lamp that is on" },
];

const Quilt = () => {
  ImageList(
    {
      variant: "quilted",
      cols: { xs: 2, sm: 4 },
      rowHeight: 110,
      contentDescription: "Last year",
    },
    () => {
      for (const { src, alt, cols, rows } of PICTURES) key(src, () => {
        ImageListItem({ cols, rows }, () =>
          Image({ src: publicUrl(src), contentDescription: alt }),
        );
      });
    },
  );
};
export default Quilt;
