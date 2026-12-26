/** Pages that are made of code and not of a text. Search and sitemap need to know what they are about. */
export const OWN_PAGES = {
  "/theme": {
    title: "Try a theme",
    description: "Choose an accent, corners, density, and light or dark. The components change while you do, and the code is ready to copy.",
  },
  "/tokens": {
    title: "Tokens",
    description: "Every color, text style, corner, distance, height, shadow, and duration of Compose UI, read from the theme, with the contrast of the colors.",
  },
} as const;
