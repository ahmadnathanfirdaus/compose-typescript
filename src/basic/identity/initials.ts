/** After these signs of South and Southeast Asian scripts, the next consonant is written as a part of the same letter. */
const JOINERS = "\\u094D\\u09CD\\u0A4D\\u0ACD\\u0B4D\\u0C4D\\u0CCD\\u0D4D\\u0DCA\\u1039\\u17D2\\u1B44\\uA9C0";
// Written out instead of Intl.Segmenter, because a server and a browser with other versions of Unicode would not agree.
const LETTER = new RegExp(`\\p{L}(?:[${JOINERS}]\\u200D?\\p{L}|\\p{M})*|\\p{N}`, "u");
const PICTURE = /\p{RI}\p{RI}|\p{Extended_Pictographic}(?:\p{EMod}|\uFE0F)?(?:\u200D\p{Extended_Pictographic}(?:\p{EMod}|\uFE0F)?)*/u;

/** Thai and Lao write some vowels before the consonant they follow, and people go by the consonant. */
const LEADING_VOWELS = /^[\u0E40-\u0E44\u0EC0-\u0EC4]+(?=\p{L})/u;
/** One sign is a whole syllable or word here, and two from different words would read as another name. */
const ONE_SIGN = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
/** Letters of these scripts would join to one shape. */
const JOINED = /^[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}]/u;
/** Has capitals in Unicode, but nobody starts a name with them, and few fonts have them. */
const WITHOUT_CAPITALS = /^\p{Script=Georgian}/u;

const firstLetter = (word: string): string | undefined => LETTER.exec(word.replace(LEADING_VOWELS, ""))?.[0];
/** Not toLocaleUpperCase(), which gives something else on a server with another language. */
const capital = (letter: string): string => (WITHOUT_CAPITALS.test(letter) ? letter : letter.toUpperCase());

/**
 * One or two letters for a name, in any script: "Ana Maria Putri" is AP, "budi" is B, "山田 太郎" is 山. Titles in brackets and emoji are
 * skipped, unless there is nothing else. "" when the name has nothing to show.
 */
export const initialsOf = (name: string, count: 1 | 2 = 2): string => {
  const plain = name.normalize("NFC").trim();
  // A mail address or a user name.
  const words = (/^\S+@\S+$/.test(plain) ? plain.split("@")[0] : plain).replace(/[([{（【].*?[)\]}）】]/gu, " ").split(/[\s\u00B7\u30FB._]+/u);
  const letters = words.map(firstLetter).filter((letter) => letter !== undefined);
  if (!letters.length) return PICTURE.exec(plain)?.[0] ?? firstLetter(plain)?.toUpperCase() ?? "";
  const first = capital(letters[0]);
  if (count === 1 || letters.length === 1 || ONE_SIGN.test(first)) return first;
  const last = letters.at(-1)!;
  return `${first}${JOINED.test(first) ? "\u200C" : ""}${capital(last)}`;
};

/** A number below `count` that is always the same for a name, for its color. Capitals and spaces around it make no difference. */
export const numberOfName = (name: string, count: number): number => {
  let hash = 0x811c9dc5;
  for (const sign of name.normalize("NFC").trim().toLowerCase()) hash = Math.imul(hash ^ sign.codePointAt(0)!, 0x01000193);
  // The low bits alone repeat for names that are alike.
  return ((hash ^ (hash >>> 15)) >>> 0) % count;
};
