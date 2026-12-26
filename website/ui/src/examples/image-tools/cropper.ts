import {
  Arrangement, Column, Image, LaunchedEffect, Modifier, mutableStateOf,
  publicUrl, remember, rememberCoroutineScope,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import {
  processImage, rememberImageCropper, type ImagePresetName,
} from "compose-typescript/image";
import { ImageCropper, ImageQualityPicker } from "compose-typescript/ui/image";
import { rememberObjectUrl } from "compose-typescript/files";

const labels = {
  area: "Part to keep",
  hint: "Arrow keys move, plus and minus zoom, brackets turn.",
  zoom: "Zoom",
  rotateLeft: "Turn left",
  rotateRight: "Turn right",
  reset: "Start over",
  failed: "This browser cannot show this picture.",
};

const ProfilePicture = () => {
  const photo = remember(() => mutableStateOf<Blob | null>(null));
  const result = remember(() => mutableStateOf<Blob | null>(null));
  const quality = remember(() => mutableStateOf<ImagePresetName>("medium"));
  const cropper = rememberImageCropper({ aspectRatio: 1 });
  const scope = rememberCoroutineScope();
  LaunchedEffect(true, async ({ signal }) => {
    const answer = await fetch(publicUrl("/samples/hills.jpg"), { signal });
    photo.value = await answer.blob();
  });

  const crop = () =>
    scope.launch(async (signal) => {
      const area = cropper.toOptions();
      if (photo.value && area)
        result.value = (
          await processImage(photo.value, {
            ...area,
            resize: { width: 160, height: 160, fit: "cover" },
            signal,
          })
        ).file;
    });
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(16),
      horizontalAlignment: "stretch",
    },
    () => {
      ImageCropper({
        state: cropper,
        src: publicUrl("/samples/hills.jpg"),
        labels,
        shape: "circle",
        height: 260,
      });
      Button({ enabled: cropper.isReady, onClick: crop }, () => Text("Cut it out"));
      const url = rememberObjectUrl(result.value);
      if (url)
        Image({
          src: url,
          contentDescription: "The part that was cut out",
          width: 160,
          height: 160,
          modifier: Modifier.borderRadius("50%"),
        });
      ImageQualityPicker({
        label: "Size of the whole photo",
        files: photo.value ? [photo.value] : [],
        value: quality.value,
        onValueChange: (value) => (quality.value = value),
        labels: { original: "Original", medium: "Medium", small: "Small" },
      });
    },
  );
};
export default ProfilePicture;
