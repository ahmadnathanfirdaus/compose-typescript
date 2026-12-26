import { mix, Modifier } from "../../framework.ts";
import { Colors } from "../theme/theme.ts";

/** Pictures are judged against black, whatever the theme and the color mode are. */
export const BLACK = "#000";
/** Behind text on a picture. Dark enough for a white one. */
export const SHADE = mix(BLACK, 75, "transparent");

/** For everything on a picture: the dark colors of the theme, also on a light page, so controls are always light on dark. */
export const onPicture = Modifier.attr("data-k-mode", "dark").color(Colors.onSurface);
