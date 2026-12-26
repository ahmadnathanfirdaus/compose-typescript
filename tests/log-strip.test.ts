// @vitest-environment node
import { join } from "node:path";
import { build, parseAst } from "vite";
import { describe, expect, it } from "vitest";
import { stripLogCalls, stripLogs } from "../plugin/strip-logs.js";

const IMPORT = 'import { Log } from "compose-typescript/log";\n';
const strip = (code: string) => stripLogCalls(code, parseAst(code))?.code ?? null;

describe("stripping Log.v and Log.d", () => {
  it("takes the call with its arguments, wherever it stands", () => {
    const code = `${IMPORT}const f = (a) => Log.d("T", \`x \${a}\`, g(a));\nok && Log.v("T", () => "x"), Log?.d("T", "x");\nfoo()\nLog["d"]("T", "x")\nLog.i("T", "stays", () => Log.d("T", "inner"));`;
    expect(strip(code)).toBe(`${IMPORT}const f = (a) => undefined;\nok && undefined, undefined;\nfoo()\nundefined\nLog.i("T", "stays", () => undefined);`);
  });

  it("answers the question whether somebody listens", () => {
    expect(strip(`${IMPORT}if (Log.isLoggable("d", "T")) a(); if (Log.isLoggable("i")) b(); if (Log.isLoggable(level)) c();`))
      .toBe(`${IMPORT}if (false) a(); if (Log.isLoggable("i")) b(); if (Log.isLoggable(level)) c();`);
  });

  it("knows other names for it", () => {
    expect(strip('import { Log as L } from "compose-typescript/log";\nL.d("T", "x"); Log.d("T", "x");')).toContain("undefined; Log.d(");
    expect(strip('import * as logging from "compose-typescript/log";\nlogging.Log.d("T", "x"); logging.d();')).toContain("undefined; logging.d();");
  });

  it("leaves everything else with that name alone", () => {
    expect(strip('import { Log } from "./log.js";\nLog.d("T", "x");')).toBeNull();
    for (const other of ["(Log) => Log.d(1)", "({ a: [Log] }) => Log.d(1)", "() => { const Log = x; Log.d(1); }", "function Log() { Log.d(1); }", "() => { try {} catch (Log) { () => Log.d(1); } }"]) {
      expect(strip(`${IMPORT}g(${other});`), other).toBeNull();
    }
    expect(strip(`${IMPORT}const a = { Log: 1, d() { Log.d(1); } };`)).toContain("d() { undefined; }");
  });

  it("works in a real build, unless the lines are to be kept", async () => {
    const page = `${IMPORT}const helper = (n) => "GONE_helper" + n;
      document.title = "STAYS_title";
      Log.d("GONE_tag", \`GONE_text \${document.title}\`, { GONE_key: helper(1) });
      if (Log.isLoggable("v")) console.log("GONE_guarded");
      Log.w("STAYS_tag", "STAYS_text");`;
    const bundle = async (keep: boolean) => {
      const { output } = await build({
        configFile: false, logLevel: "error", mode: "production",
        resolve: { alias: { "compose-typescript/log": join(import.meta.dirname, "../src/log/index.ts") } },
        plugins: [{ name: "page", resolveId: (id) => (id === "page.js" ? "\0page.js" : null), load: (id) => (id === "\0page.js" ? page : null) }, stripLogs({ keep })],
        build: { write: false, rollupOptions: { input: "page.js" } },
      }) as { output: { code?: string }[] };
      return output.map((o) => o.code).join("");
    };
    const [stripped, kept] = [await bundle(false), await bundle(true)];
    expect(stripped).not.toContain("GONE");
    for (const text of ["STAYS_title", "STAYS_tag", "STAYS_text"]) expect(stripped).toContain(text);
    for (const text of ["GONE_tag", "GONE_text", "GONE_key", "GONE_helper", "GONE_guarded"]) expect(kept).toContain(text);
  });
});
