/** `percent` of the first color in the second: mix(theme.colors.primary, 14, theme.colors.paper). Mix with "transparent" to let the background through. */
export const mix = (color: string, percent: number, other: string): string => `color-mix(in oklab, ${color} ${percent}%, ${other})`;
