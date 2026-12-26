import { Box, Icon, Modifier, publicUrl } from "compose-typescript";
import { IconButton, Shapes, Text } from "compose-typescript/ui";
import {
  AutoplayWhenVisible, VideoSurface, rememberPlayerState,
} from "compose-typescript/video";

const PLAY = "M8 5l11 7-11 7z";
const PAUSE = ["M8 5v14", "M16 5v14"];

const SilentLoop = () => {
  const player = rememberPlayerState({ muted: true });
  // Plays while it is in view. With reduced motion or data saving on, it waits for
  // a press.
  AutoplayWhenVisible({ player });
  Box(
    { modifier: Modifier.fillMaxWidth().borderRadius(Shapes.medium).clip() },
    () => {
      VideoSurface({
        player,
        src: publicUrl("/samples/waves.mp4"),
        poster: publicUrl("/samples/waves.jpg"),
        contentDescription: "Slow waves of color",
        loop: true,
        modifier: Modifier.fillMaxWidth().aspectRatio(16 / 9),
      });
      IconButton(
        {
          contentDescription: player.isPlaying ? "Pause" : "Play",
          variant: "filled",
          onClick: player.togglePlaying,
          modifier: Modifier.margin(12),
        },
        () => Icon(player.isPlaying ? PAUSE : PLAY),
      );
    },
  );
  Text(
    "Only the picture comes from the framework here; the button is an ordinary one.",
  );
};
export default SilentLoop;
