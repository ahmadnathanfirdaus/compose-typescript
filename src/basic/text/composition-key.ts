/**
 * true while a key belongs to an input method, e.g. for Japanese or Chinese. Enter then accepts a word and must not
 * send anything. Safari reports that key after the composition ended, but still with this code.
 */
export const isComposingKey = (e: KeyboardEvent): boolean => e.isComposing || e.keyCode === 229;
