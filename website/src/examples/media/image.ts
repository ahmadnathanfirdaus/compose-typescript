import { Image, Modifier, publicUrl } from "compose-typescript";
import { Shapes } from "compose-typescript/ui";

const Photo = () => {
  Image({
    src: publicUrl("/samples/hills.svg"),
    contentDescription: "Three rows of hills under an evening sky",
    // The size is known before the file arrives, so nothing below it moves.
    width: 960,
    height: 480,
    contentScale: "cover",
    modifier: Modifier.fillMaxWidth().height(220).borderRadius(Shapes.medium),
  });
};
export default Photo;
