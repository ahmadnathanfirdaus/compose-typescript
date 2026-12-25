/** Where the caret goes when the text on screen differs from the value. Both count characters before the caret. */
export interface OffsetMapping {
  originalToTransformed(offset: number): number;
  transformedToOriginal(offset: number): number;
}
export interface TransformedText {
  text: string;
  offsetMapping: OffsetMapping;
}

/**
 * Shows a value in another way while the value itself stays as it is: "1000000" on screen as "1.000.000".
 * Write your own with transformedText().
 */
export interface VisualTransformation {
  /** Runs while composing, so the same value has to give the same text on the server and in the browser. */
  filter(value: string): TransformedText;
  /** What was typed or pasted, turned into characters of the value. `atStart` tells whether it replaces the first ones. */
  clean?(typed: string, atStart: boolean): string;
  /** Cuts off what cannot be shown, once the edit is part of the value. */
  limit?(value: string): string;
  /** Leaves hiding the characters to the browser, so password managers keep working. */
  isPassword?: boolean;
}

/**
 * For transformations that only add characters: `places[i]` is where character i of the value is in the new text.
 * The caret then stays right behind the character it was behind.
 */
export const transformedText = (text: string, places: number[]): TransformedText => ({
  text,
  offsetMapping: {
    originalToTransformed: (offset) => (offset <= 0 ? places[0] ?? 0 : (places[Math.min(offset, places.length) - 1] ?? -1) + 1),
    transformedToOriginal: (offset) => {
      const behind = places.findIndex((place) => place >= offset);
      return behind < 0 ? places.length : behind;
    },
  },
});

/** Dots instead of characters. SecureTextField adds a button that shows them. */
export const PasswordVisualTransformation = (): VisualTransformation => PASSWORD;
const PASSWORD: VisualTransformation = {
  isPassword: true,
  filter: (value) => transformedText(value, Array.from(value, (_, i) => i)),
};
