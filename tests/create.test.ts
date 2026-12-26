import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const TEMPLATES = ["site", "app", "plain", "library"];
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

  test("a design of one's own is right for TypeScript, and nothing of Compose UI is in it", async () => {
    await createLinked("plain", "plain");
    await Promise.all([tool("plain", "tsc", ["-p", "tsconfig.json"]), tool("plain", "vite", ["build", "--sourcemap"])]);
    expect(await read("plain/dist/index.html")).toContain("Packing list");
    const files = (await readdir(join(folder, "plain/dist"), { recursive: true })).filter((file) => /\.(html|js)$/.test(file));
    for (const file of files) expect(await read(`plain/dist/${file}`), file).not.toMatch(/--ui-|theme-ui/);
    // The map of a file names every module that has code in it.
    const maps = files.filter((file) => file.endsWith(".js")).map(async (file) => JSON.parse(await read(`plain/dist/${file}.map`)).sources as string[]);
    const sources = (await Promise.all(maps)).flat();
    expect(sources.some((source) => source.includes("/src/basic/"))).toBe(true);
    expect(sources.filter((source) => source.includes("/src/ui/"))).toEqual([]);
  }, 60_000);

  test("a package passes its own tests, and works in another project once it is packed", async () => {
    await createLinked("my-rating", "library");
    await Promise.all([
      tool("my-rating", "tsc", ["-p", "tsconfig.json"]), tool("my-rating", "vite", ["build"]),
      tool("my-rating", "vitest", ["run", "--reporter=json", "--outputFile=report.json"], "test"),
      run("npm", ["pack"], { cwd: join(folder, "my-rating"), env }), createLinked("user", "plain"),
    ]);
    expect(JSON.parse(await read("my-rating/report.json"))).toMatchObject({ success: true, numPassedTests: 4 });
    expect(await read("my-rating/dist-demo/index.html")).toContain("Rating out of ten");

    const installed = join(folder, "user/node_modules/my-rating");
    await mkdir(installed);
    await run("tar", ["xzf", join(folder, "my-rating/my-rating-0.1.0.tgz"), "-C", installed, "--strip-components", "1"]);
    expect((await readdir(installed)).sort()).toEqual(["README.md", "dist", "package.json", "src"]);
    await writeFile(join(folder, "user/src/pages/index.ts"), `import { copyTheme, createApp } from "compose-typescript";
import { Rating, ratingTheme, type RatingProps } from "my-rating";
export const crimson = () => createApp({ pages: {}, themes: [copyTheme(ratingTheme, { colors: { star: "crimson" } })] });
const rating: RatingProps = { label: "First", value: 2, onValueChange: (value) => console.log(value.toFixed()) };
const Page = () => { Rating(rating); Rating({ ...rating, label: "Second" }); };
export default Page;`);
    await writeFile(join(folder, "user/package.json"), (await read("user/package.json")).replace('"dependencies": {', '"dependencies": {\n    "my-rating": "^0.1.0",'));
    await Promise.all([tool("user", "tsc", ["-p", "tsconfig.json"]), tool("user", "vite", ["build"])]);
    const html = await read("user/dist/index.html");
    expect(html.match(/aria-label="(First|Second)"/g)).toHaveLength(2);
    expect(html).toContain("--rating-colors-star:");
  }, 60_000);

  test("no name of the project is left open", async () => {
    for (const template of TEMPLATES) {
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
    await expect(create("other", "--template", "toString")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("site, app, plain, library") });
    expect(await readdir(folder)).not.toContain("other");
  });

  test("asks for the version of the framework that is released with it", async () => {
    const { version } = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
    expect(JSON.parse(await readFile(join(ROOT, "create/package.json"), "utf8")).version).toBe(version);
    for (const template of TEMPLATES) {
      const { dependencies, peerDependencies, devDependencies } = JSON.parse(await readFile(join(ROOT, `create/templates/${template}/package.json`), "utf8"));
      const isPackage = template === "library";
      expect(isPackage ? [peerDependencies, devDependencies] : [dependencies], template).toSatisfy((lists: Record<string, string>[]) =>
        lists.every((list) => list["compose-typescript"] === `^${version}`));
    }
    expect(await readFile(join(ROOT, "website/content/docs/getting-started.md"), "utf8")).toContain(`"compose-typescript": "^${version}"`);
  });
});
