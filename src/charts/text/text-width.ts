const NARROW = /[\s.,:;'’|!()[\]ijlftrI1/-]/;
const WIDE = /[A-ZMWmw%@&€$+=<>~]/;
/** Chinese, Japanese, and Korean letters are as wide as they are high. */
const SQUARE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/;

/**
 * About how wide a text is, in em. The server has no fonts to measure with, so this is a little more than most fonts need. Labels that
 * are decided by it have some air between them in a narrow font, and do not run into each other in a wide one.
 */
export const textWidth = (text: string): number => {
  let width = 0;
  for (const letter of text) width += /\p{M}/u.test(letter) ? 0 : SQUARE.test(letter) ? 1.05 : NARROW.test(letter) ? 0.4 : WIDE.test(letter) ? 0.8 : 0.6;
  return width;
};
