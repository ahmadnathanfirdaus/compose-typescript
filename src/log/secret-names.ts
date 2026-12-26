/** Names are compared without upper case, spaces, and signs: "apikey" stands for apiKey, API_KEY, and x-api-key. */
const names = new Set([
  "password", "passwd", "passphrase", "passcode", "secret", "token", "authorization", "cookie", "credential", "apikey", "accesskey",
  "privatekey", "sessionid", "cardnumber", "creditcard", "pwd", "jwt", "pin", "otp", "cvv", "cvc", "ssn",
]);
/** From here on a name also counts in the middle of another word. "pin" must not hide "shipping". */
const LONG_NAME = 5;

const compact = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const wordsOf = (name: string): string[] => (name.match(/\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\p{N}+/gu) ?? []).map((word) => word.toLowerCase());

export const addSecretNames = (more: readonly string[]): void => {
  for (const name of more) if (compact(name)) names.add(compact(name));
};

export const isSecretName = (field: string): boolean => {
  const [whole, words] = [compact(field), wordsOf(field)];
  for (const name of names) if (name.length < LONG_NAME ? whole === name || words.includes(name) : whole.includes(name)) return true;
  return false;
};
