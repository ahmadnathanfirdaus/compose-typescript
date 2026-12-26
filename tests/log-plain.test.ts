import { describe, expect, it, vi } from "vitest";
import { configureLog, toPlain } from "../src/log/index.ts";
import { plainText } from "../src/log/plain.ts";
import { mutableStateListOf } from "../src/runtime/state-list.ts";
import { mutableStateOf } from "../src/runtime/state.ts";

describe("toPlain", () => {
  it("hides fields by name, however they are written", () => {
    const secret = "hunter2";
    for (const name of ["password", "newPassword", "user_password", "accessToken", "X-API-Key", "APIKey", "Set-Cookie", "PIN", "pinCode", "client.secret", "tokens"]) {
      expect(toPlain({ [name]: secret }), name).toEqual({ [name]: "[hidden]" });
    }
    for (const name of ["shipping", "mapping", "name", "author", "options"]) expect(toPlain({ [name]: secret }), name).toEqual({ [name]: secret });
  });

  it("hides them deep inside, in maps, headers, forms, state, and errors", () => {
    const form = new FormData();
    form.set("password", "hunter2");
    const error = Object.assign(new Error("no", { cause: { token: "hunter2" } }), { body: { otp: 123456 } });
    const all = { a: [{ b: { token: { value: "hunter2" } } }], map: new Map([["secret", "hunter2"]]), headers: new Headers({ authorization: "hunter2" }), form, state: mutableStateOf({ pwd: "hunter2" }), list: mutableStateListOf({ jwt: "hunter2" }), error };
    const text = JSON.stringify(toPlain(all));
    expect(text).not.toMatch(/hunter2|123456/);
    expect(text.match(/\[hidden\]/g)).toHaveLength(8);
  });

  it("still tells whether there is one", () => {
    expect(toPlain({ token: null, password: undefined, hasPassword: true })).toEqual({ token: null, password: "undefined", hasPassword: true });
  });

  it("takes more names, also short ones", () => {
    configureLog({ redact: ["NIK", "mother name"] });
    expect(toPlain({ nik: 1, userNik: 2, motherName: "x", nikon: 3 })).toEqual({ nik: "[hidden]", userNik: "[hidden]", motherName: "[hidden]", nikon: 3 });
  });

  it("hides secrets inside of texts", () => {
    const cases: [string, string][] = [
      ["GET /a?page=2&access_token=abc.def&x=1", "GET /a?page=2&access_token=[hidden]&x=1"],
      ['answer {"password": "my pass, \\" word", "name":"Tea"}', 'answer {"password":"[hidden]", "name":"Tea"}'],
      ['{"token":"cut in the mid', '{"token":"[hidden]"'],
      ["Authorization: Bearer abc.def-ghi", "Authorization: Bearer [hidden]"],
      ["got eyJhbGciOi.eyJzdWIi.c2ln", "got [hidden]"],
      ["https://ann:pw@example.com/a", "https://[hidden]@example.com/a"],
      ["token expired, basic information: a=b", "token expired, basic information: a=b"],
    ];
    for (const [text, expected] of cases) expect(plainText(text)).toBe(expected);
  });

  it("makes everything survive JSON", () => {
    class Empty {}
    const circular: Record<string, unknown> = { name: "a" };
    circular["self"] = circular;
    const failing = { get price() { throw new Error("no"); }, ok: 1 };
    const shared = { id: 1 };
    expect(toPlain([1n, NaN, undefined, Symbol("s"), new Date(0), new Date(NaN), new Set([1]), new URL("https://a.b/?token=x"), new Uint8Array(3), new Empty(), document.createElement("p"), globalThis, null]))
      .toEqual(["1", "NaN", "undefined", "Symbol(s)", "1970-01-01T00:00:00.000Z", "[Invalid Date]", [1], "https://a.b/?token=[hidden]", "[Uint8Array]", "[Empty]", "<p>", expect.stringMatching(/^\[/), null]);
    expect(toPlain(circular)).toEqual({ name: "a", self: "[circular]" });
    expect(toPlain([shared, shared])).toEqual([{ id: 1 }, { id: 1 }]);
    expect(toPlain(failing)).toEqual({ price: "[not readable]", ok: 1 });
    expect(toPlain({ toJSON: () => ({ token: "x" }) })).toEqual({ token: "[hidden]" });
  });

  it("keeps the stack and the cause of an error", () => {
    const plain = toPlain(new TypeError("no price", { cause: new Error("offline") })) as Record<string, any>;
    expect(plain).toMatchObject({ name: "TypeError", message: "no price", cause: { name: "Error", message: "offline" } });
    expect(plain["stack"]).toMatch(/^\s+at .*log-plain\.test\.ts/);
  });

  it("stays small and quick, whatever it gets", () => {
    const deep = (depth: number): unknown => (depth ? Array.from({ length: 50 }, () => deep(depth - 1)) : "x");
    expect(JSON.stringify(toPlain(deep(4))).length).toBeLessThan(10_000);
    const generator = vi.fn(function* () { yield 1; });
    const once = generator();
    toPlain(once);
    expect([...once]).toEqual([1]);
    const start = performance.now();
    for (const text of ["a".repeat(100_000), '"'.repeat(100_000), "//".repeat(50_000), "eyJ.".repeat(20_000), '"a":"' + "\\".repeat(100_000)]) expect(plainText(text).length).toBeLessThan(4_200);
    expect(performance.now() - start).toBeLessThan(300);
  });
});
