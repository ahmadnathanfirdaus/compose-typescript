import { describe, expect, it } from "vitest";
import { LocalLocale } from "../src/i18n/locale.ts";
import { CompositionLocalProvider, createStringResources, renderToString } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

const id = {
  home: "Beranda",
  friends: { other: "%d teman" },
  shared: { other: "%1$s dan %2$d teman lain" },
  days: ["Senin", "Selasa"],
};
const en = {
  home: "Home",
  friends: { one: "%d friend", other: "%d friends" },
  shared: { one: "%1$s and %2$d other friend", other: "%1$s and %2$d other friends" },
  days: ["Monday", "Tuesday"],
};
const strings = createStringResources({ default: id, translations: { en } });

describe("plurals and arrays", () => {
  it("picks the form by the rules of the language", () => {
    const { getPluralString } = strings;
    expect([0, 1, 2].map((n) => getPluralString("en", "friends", n))).toEqual(["0 friends", "1 friend", "2 friends"]);
    expect([0, 1, 2].map((n) => getPluralString("id", "friends", n))).toEqual(["0 teman", "1 teman", "2 teman"]);
    expect(getPluralString("en", "shared", 1, "Budi", 1)).toBe("Budi and 1 other friend");
    expect(getPluralString("fr", "friends", 1)).toBe("1 teman");
  });

  it("uses every category of a language with more than two", () => {
    const { getPluralString } = createStringResources({
      default: { files: { other: "%d berkas" } },
      translations: { ru: { files: { one: "%d файл", few: "%d файла", many: "%d файлов", other: "%d файла" } } },
    });
    expect([1, 3, 5, 21].map((n) => getPluralString("ru", "files", n))).toEqual(["1 файл", "3 файла", "5 файлов", "21 файл"]);
  });

  it("follows the language of the page inside composables", () => {
    const Page = () => {
      Text(strings.stringResource("home"));
      Text(strings.pluralStringResource("friends", 1));
      Text(strings.stringArrayResource("days").join());
    };
    const { html } = renderToString(() => CompositionLocalProvider([LocalLocale.provides("en")], () => Page()));
    expect(html.replace(/<[^>]+>/g, " ").trim().split(/\s{2,}/)).toEqual(["Home", "1 friend", "Monday,Tuesday"]);
  });

  it("turns missing translations into type errors", () => {
    // @ts-expect-error "home" is missing
    createStringResources({ default: { home: "a", back: "b" }, translations: { en: { back: "b" } } });
    // @ts-expect-error English also needs "one"
    createStringResources({ default: { friends: { other: "a" } }, translations: { en: { friends: { other: "b" } } } });
    // @ts-expect-error a list cannot be translated by a text
    createStringResources({ default: { days: ["a"] }, translations: { en: { days: "b" } } });
    // Indonesian needs one form, even when the default language has two.
    createStringResources({ default: { friends: { one: "a", other: "b" } }, translations: { id: { friends: { other: "c" } } } });
    // Only checked by TypeScript, never called.
    void (() => {
      // @ts-expect-error not a plural
      strings.getPluralString("en", "home", 1);
      // @ts-expect-error not a plain text
      strings.getString("en", "days");
    });
  });
});
