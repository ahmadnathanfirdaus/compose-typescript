import { Image, key, publicUrl } from "compose-typescript";
import {
  IconButton, ImageList, ImageListItem, ImageListItemBar, SvgIcon,
} from "compose-typescript/material";

const HEART =
  "M12 21C6 16.500 2 13 2 8.500A5 5 0 0 1 12 6a5 5 0 0 1 10 2.500C22 13 18 16.500 12 21z";
const THINGS = [
  { name: "lamp", title: "Desk lamp", by: "from Lea" },
  { name: "radio", title: "Radio", by: "from Nils" },
  { name: "clock", title: "Wall clock", by: "from Mara" },
  { name: "toaster", title: "Toaster", by: "from Jonas" },
];

const Things = () => {
  ImageList({ cols: { xs: 2, md: 4 }, contentDescription: "This Saturday" }, () => {
    for (const { name, title, by } of THINGS) key(name, () => {
      ImageListItem(() => {
        // The bar says what it is, so the picture says nothing.
        const src = publicUrl(`/samples/things/${name}.svg`);
        Image({ src, contentDescription: "" });
        ImageListItemBar({
          title,
          subtitle: by,
          actionIcon: () =>
            IconButton(
              {
                contentDescription: `Remember the ${title.toLowerCase()}`,
                color: "inherit",
                onClick: () => {},
              },
              () => SvgIcon(HEART),
            ),
        });
      });
    });
  });
};
export default Things;
