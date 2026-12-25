import {
  Arrangement, Button, Modifier, Row, Text, publicUrl,
} from "compose-typescript";
import {
  VideoPlayer, formatMediaTime, rememberPlayerState,
} from "compose-typescript/video";

const Clip = () => {
  const player = rememberPlayerState();
  VideoPlayer({
    player,
    src: publicUrl("/samples/waves.mp4"),
    poster: publicUrl("/samples/waves.jpg"),
    width: 640,
    height: 360,
    loop: true,
    contentDescription: "Slow waves of color",
  });
  // The same state also works from outside the player.
  Row(
    {
      horizontalArrangement: Arrangement.spacedBy(12),
      verticalAlignment: "center",
      modifier: Modifier.padding({ top: 12 }),
    },
    () => {
      Button(
        { size: "small", variant: "outlined", onClick: player.togglePlaying },
        () => Text(player.isPlaying ? "Pause" : "Play"),
      );
      Text(formatMediaTime(player.positionMs));
    },
  );
};
export default Clip;
