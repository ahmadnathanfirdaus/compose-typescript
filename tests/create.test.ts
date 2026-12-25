import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const run = promisify(execFile);
const env = { ...process.env, NODE_ENV: "production", VITEST: undefined, npm_config_user_agent: "pnpm/10.0.0 node/v24" } as unknown as NodeJS.ProcessEnv;
let folder = "";

const create = (...args: string[]) => run(process.execPath, [join(ROOT, "create/index.js"), ...args], { cwd: folder, env });
const tool = (project: string, name: string, args: string[], mode = "production") =>
  run(join(ROOT, "node_modules/.bin", name), args, { cwd: join(folder, project), env: { ...env, NODE_ENV: mode } });
/** Creates a project that finds the packages that are installed here. */
const createLinked = async (project: string, template: string) => {
  await create(project, "--template", template);
  await mkdir(join(folder, project, "node_modules"));
  await symlink(ROOT, join(folder, project, "node_modules/compose-typescript"));
};
const read = (path: string) => readFile(join(folder, path), "utf8");

// Inside node_modules, so vite and typescript are found from there.
beforeAll(async () => { folder = await mkdtemp(join(ROOT, "node_modules/.create-")); });
afterAll(() => rm(folder, { recursive: true, force: true }));

describe("npm create compose-typescript", () => {
  test("a website is right for TypeScript and is exported to HTML", async () => {
    await createLinked("My Site", "site");
    expect(JSON.parse(await read("My Site/package.json")).name).toBe("my-site");
    expect(await read("My Site/.gitignore")).toContain("node_modules");
    await Promise.all([tool("My Site", "tsc", ["-p", "tsconfig.json"]), tool("My Site", "vite", ["build"])]);
    expect(await read("My Site/dist/index.html")).toContain("Pressed 0 times");
    expect(await read("My Site/dist/notes/fern/index.html")).toContain("Twice a week");
  }, 60_000);

  test("an app is right for TypeScript, builds, and passes its own tests", async () => {
    await createLinked("app", "app");
    await Promise.all([
      tool("app", "tsc", ["-p", "tsconfig.json"]), tool("app", "vite", ["build"]),
      tool("app", "vitest", ["run", "--reporter=json", "--outputFile=report.json"], "test"),
    ]);
    expect(JSON.parse(await read("app/report.json"))).toMatchObject({ success: true, numPassedTests: 8 });
    expect(await readdir(join(folder, "app/dist"))).toContain("index.html");
  }, 60_000);

  test("no name of the project is left open", async () => {
    for (const template of ["site", "app"]) {
      await create(`names-${template}`, "-t", template);
      for (const file of await readdir(join(folder, `names-${template}`), { recursive: true, withFileTypes: true })) {
        if (file.isFile()) expect(await readFile(join(file.parentPath, file.name), "utf8"), file.name).not.toContain("{{");
      }
    }
  });

  test("tells the next steps for the tool that started it", async () => {
    const { stdout } = await create("steps");
    expect(stdout).toContain("  cd steps\n  pnpm install\n  pnpm run dev\n");
  });

  test("never writes into a folder with files, and knows its templates", async () => {
    await mkdir(join(folder, "full"));
    await writeFile(join(folder, "full/notes.txt"), "mine");
    await expect(create("full")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("already has files") });
    expect(await readdir(join(folder, "full"))).toEqual(["notes.txt"]);
    await expect(create("other", "--template", "toString")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("site, app") });
    expect(await readdir(folder)).not.toContain("other");
  });

  test("asks for the version of the framework that is released with it", async () => {
    const { version } = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
    expect(JSON.parse(await readFile(join(ROOT, "create/package.json"), "utf8")).version).toBe(version);
    for (const template of ["site", "app"]) {
      expect(JSON.parse(await readFile(join(ROOT, `create/templates/${template}/package.json`), "utf8")).dependencies["compose-typescript"]).toBe(`^${version}`);
    }
    expect(await readFile(join(ROOT, "website/content/docs/getting-started.md"), "utf8")).toContain(`"compose-typescript": "^${version}"`);
  });
});
