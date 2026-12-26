import {
  Arrangement, Row, key, mutableStateOf, publicUrl, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import {
  ImageViewer, type ImageViewerLabels, type ViewerItem,
} from "compose-typescript/ui/image";

const PHOTOS: ViewerItem[] = [
  {
    id: "hills",
    src: publicUrl("/samples/hills.jpg"),
    contentDescription: "Three rows of hills",
    caption: "Zoom with a pinch, the wheel, or a double click.",
  },
  {
    id: "drawing",
    src: publicUrl("/samples/hills.svg"),
    contentDescription: "The same hills as a drawing",
    caption: "Swipe or use the arrow keys.",
  },
];
const labels: ImageViewerLabels = {
  viewer: "Photos",
  close: "Close",
  previous: "Previous photo",
  next: "Next photo",
  position: (index, count) => `${index} of ${count}`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  loading: "Loading the photo",
  failed: "This photo could not be loaded.",
};

const Photos = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const index = remember(() => mutableStateOf(0));
  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
    PHOTOS.forEach((photo, i) =>
      key(photo.id, () => {
        Button(
          {
            variant: "outlined",
            onClick: () => {
              index.value = i;
              isOpen.value = true;
            },
          },
          () => Text(photo.contentDescription),
        );
      }),
    );
  });
  ImageViewer({
    open: isOpen.value,
    items: PHOTOS,
    index: index.value,
    labels,
    onIndexChange: (i) => (index.value = i),
    onDismissRequest: () => (isOpen.value = false),
  });
};
export default Photos;
