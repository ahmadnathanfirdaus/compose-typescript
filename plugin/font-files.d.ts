/** A font with its weights and sizes, for `fonts` of defineTheme(). Read by the Vite plugin. */
declare module "*?font" {
  const font: import("compose-typescript").FontFile & { src: string };
  export default font;
}
