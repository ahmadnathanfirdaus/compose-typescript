/**
 * Runs suite.ts inside of a real VS Code, which is downloaded once. It has a profile and a folder for extensions of its own, so the
 * VS Code of whoever runs this is not touched.
 *
 *   node tests/editor/run.mjs [version] [--typescript-7]
 *
 * --typescript-7: with the language server of TypeScript 7, and without the built-in one.
 *
 * COMPOSE_VSCODE_FOLDER: where VS Code and its profile go. Default: a folder for temporary files.
 */
import { cpSync, mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { downloadAndUnzipVSCode, runTests } from "@vscode/test-electron";
import { build } from "esbuild";

const root = resolve(import.meta.dirname, "../..");
const folder = process.env.COMPOSE_VSCODE_FOLDER ?? join(tmpdir(), "compose-vscode");
const isNative = process.argv.includes("--typescript-7");
const version = process.argv.slice(2).find((option) => !option.startsWith("--")) ?? "stable";
mkdirSync(folder, { recursive: true });

const run = mkdtempSync(join(folder, "run-"));
const workspace = join(run, "shop");
cpSync(join(import.meta.dirname, "fixture"), workspace, { recursive: true });
mkdirSync(join(workspace, "node_modules"));
symlinkSync(resolve(root, ".."), join(workspace, "node_modules/compose-typescript"), "junction");

// The editor makes a socket in its profile, and the path of a socket cannot be long.
const isShort = join(run, "profile").length < 80;
const profile = isShort ? join(run, "profile") : mkdtempSync(join(process.platform === "win32" ? tmpdir() : "/tmp", "compose-"));

const suite = join(run, "suite.js");
await build({ entryPoints: [join(import.meta.dirname, "suite.ts")], outfile: suite, bundle: true, platform: "node", format: "cjs", external: ["vscode"], logLevel: "warning" });

const vscodeExecutablePath = await downloadAndUnzipVSCode({ version, cachePath: join(folder, "vscode") });
// Older versions sometimes leave a process behind that would keep this one waiting for hours.
process.exit(await runTests({
  vscodeExecutablePath, extensionDevelopmentPath: root, extensionTestsPath: suite,
  extensionTestsEnv: { COMPOSE_TSC: isNative ? resolve(root, "node_modules/typescript/bin/tsc") : "" },
  launchArgs: [workspace, "--user-data-dir", profile, "--extensions-dir", join(run, "extensions"), "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes", "--disable-telemetry", "--disable-updates",
    ...(isNative ? ["--disable-extension", "vscode.typescript-language-features"] : [])],
}));
