import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const DESIGNS = ["compose-ui", "material", "none"];
/** Every combination that people can choose. */
const PROJECTS = [...["site", "app"].flatMap((template) => DESIGNS.map((design) => ({ template, design }))), { template: "library", design: undefined }];
const run = promisify(execFile);
const env = { ...process.env, NODE_ENV: "production", VITEST: undefined, npm_config_user_agent: "pnpm/10.0.0 node/v24" } as unknown as NodeJS.ProcessEnv;
let folder = "";

const create = (...args: string[]) => run(process.execPath, [join(ROOT, "create/index.js"), ...args], { cwd: folder, env });
const tool = (project: string, name: string, args: string[], mode = "production") =>
  run(join(ROOT, "node_modules/.bin", name), args, { cwd: join(folder, project), env: { ...env, NODE_ENV: mode } });
/** Creates a project that finds the packages that are installed here. */
const createLinked = async (project: string, template: string, design?: string) => {
  await create(project, "--template", template, ...(design ? ["--design", design] : []));
  await mkdir(join(folder, project, "node_modules"));
  await symlink(ROOT, join(folder, project, "node_modules/compose-typescript"));
};
const read = (path: string) => readFile(join(folder, path), "utf8");

/** What each design has of its own in the first page, and the folder of the framework that it comes from. */
const FOLDERS: Record<string, string | undefined> = { "compose-ui": "/src/ui/", material: "/src/material/", none: undefined };
/** No page may bring anything of a design system that was not chosen. The map of a file names every module that has code in it. */
const expectOnly = async (project: string, design: string) => {
  const files = (await readdir(join(folder, project, "dist"), { recursive: true })).filter((file) => file.endsWith(".js.map"));
  const sources = (await Promise.all(files.map(async (file) => JSON.parse(await read(`${project}/dist/${file}`)).sources as string[]))).flat();
  expect(sources.some((source) => source.includes("/src/basic/"))).toBe(true);
  for (const [name, path] of Object.entries(FOLDERS)) if (path) expect(sources.some((source) => source.includes(path)), `${name} in ${project}`).toBe(name === design);
};

/** Material Design needs Roboto, which few devices have, so a project with it brings the file along. No other project gets the package. */
const expectFont = async (project: string, design: string) => {
  const fonts = (await readdir(join(folder, project, "dist"), { recursive: true })).filter((file) => /\.woff2?$/.test(file));
  expect(fonts.map((file) => file.replace(/^.*[\\/]/, "")), project).toEqual(design === "material" ? [expect.stringMatching(/^roboto-latin-/)] : []);
  const { dependencies } = JSON.parse(await read(`${project}/package.json`));
  expect(Object.keys(dependencies), project).toEqual([...(design === "material" ? ["@fontsource-variable/roboto"] : []), "compose-typescript"]);
};

// Inside node_modules, so vite and typescript are found from there.
beforeAll(async () => { folder = await mkdtemp(join(ROOT, "node_modules/.create-")); });
afterAll(() => rm(folder, { recursive: true, force: true }));

describe("npm create compose-typescript", () => {
  test.each(DESIGNS)("a website with the design %s is right for TypeScript and is exported to HTML", async (design) => {
    const project = `My Site ${design}`;
    await createLinked(project, "site", design);
    expect(JSON.parse(await read(`${project}/package.json`)).name).toBe(`my-site-${design}`);
    expect(await read(`${project}/.gitignore`)).toContain("node_modules");
    await Promise.all([tool(project, "tsc", ["-p", "tsconfig.json"]), tool(project, "vite", ["build", "--sourcemap"])]);
    expect(await read(`${project}/dist/index.html`)).toContain(design === "none" ? "Packing list" : "Pressed 0 times");
    expect(await read(`${project}/dist/notes/index.html`)).toContain('href="/notes/fern"');
    expect(await read(`${project}/dist/notes/fern/index.html`)).toContain("Twice a week");
    expect(await read(`${project}/dist/404.html`)).toContain("<h1");
    await expectOnly(project, design);
    await expectFont(project, design);
  }, 60_000);

  test.each(DESIGNS)("an app with the design %s is right for TypeScript, builds, and passes its own tests", async (design) => {
    const project = `app-${design}`;
    await createLinked(project, "app", design);
    await Promise.all([
      tool(project, "tsc", ["-p", "tsconfig.json"]), tool(project, "vite", ["build", "--sourcemap"]),
      tool(project, "vitest", ["run", "--reporter=json", "--outputFile=report.json"], "test"),
    ]);
    expect(JSON.parse(await read(`${project}/report.json`))).toMatchObject({ success: true, numPassedTests: 8 });
    expect(await readdir(join(folder, project, "dist"))).toContain("index.html");
    await expectOnly(project, design);
    await expectFont(project, design);
  }, 60_000);

  test("a package passes its own tests, and works in another project once it is packed", async () => {
    await createLinked("my-rating", "library");
    await Promise.all([
      tool("my-rating", "tsc", ["-p", "tsconfig.json"]), tool("my-rating", "vite", ["build"]),
      tool("my-rating", "vitest", ["run", "--reporter=json", "--outputFile=report.json"], "test"),
      run("npm", ["pack"], { cwd: join(folder, "my-rating"), env }), createLinked("user", "site", "none"),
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

  test("a project looks as if it was written by hand", async () => {
    for (const { template, design } of PROJECTS) {
      const name = `by-hand-${template}-${design}`;
      await create(name, "-t", template, ...(design ? ["-d", design] : []));
      const files = (await readdir(join(folder, name), { recursive: true, withFileTypes: true })).filter((file) => file.isFile());
      // No name left open, and no file that only the command needs.
      expect(files.map((file) => file.name).filter((file) => file.startsWith("_")), name).toEqual([]);
      for (const file of files) expect(await readFile(join(file.parentPath, file.name), "utf8"), file.name).not.toContain("{{");
      const readme = await read(`${name}/README.md`);
      expect(readme.match(/^## The look$/gm) ?? [], name).toHaveLength(design ? 1 : 0);
      if (!design) continue;
      // Every component and every file of the look is used by something.
      const sources = await Promise.all(files.filter((file) => file.name.endsWith(".ts")).map((file) => readFile(join(file.parentPath, file.name), "utf8")));
      for (const file of files.filter(({ parentPath, name }) => /components$/.test(parentPath) || name === "theme.ts")) expect(sources.some((source) => source.includes(`/${file.name}"`)), `${name}: ${file.name}`).toBe(true);
    }
  });

  test("no file is there twice", async () => {
    const templates = join(ROOT, "create/templates");
    const files = (await readdir(templates, { recursive: true, withFileTypes: true })).filter((file) => file.isFile());
    const byText = new Map<string, string[]>();
    for (const file of files) {
      const path = join(file.parentPath, file.name);
      const text = await readFile(path, "utf8");
      byText.set(text, [...(byText.get(text) ?? []), path.slice(templates.length + 1)]);
    }
    expect([...byText.values()].filter((paths) => paths.length > 1)).toEqual([]);
  });

  test("tells the next steps for the tool that started it", async () => {
    const { stdout } = await create("steps");
    expect(stdout).toContain("  cd steps\n  pnpm install\n  pnpm run dev\n");
  });

  test("makes a website with Compose UI when nobody answers", async () => {
    await create("silent");
    expect(await read("silent/src/theme.ts")).toContain("compose-typescript/ui");
    expect(await readdir(join(folder, "silent/src/pages"))).toContain("notes");
    await create("silent-app", "--template", "app");
    expect(await read("silent-app/src/theme.ts")).toContain("compose-typescript/ui");
  });

  test("never writes into a folder with files, and knows its templates and designs", async () => {
    await mkdir(join(folder, "full"));
    await writeFile(join(folder, "full/notes.txt"), "mine");
    await expect(create("full")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("already has files") });
    expect(await readdir(join(folder, "full"))).toEqual(["notes.txt"]);
    await expect(create("other", "--template", "toString")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("site, app, library") });
    await expect(create("other", "--design", "bootstrap")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("compose-ui, material, none") });
    await expect(create("other", "--template", "library", "--design", "material")).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining("Leave out --design") });
    expect(await readdir(folder)).not.toContain("other");
  });

  test("asks for the version of the framework that is released with it", async () => {
    const { version } = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
    expect(JSON.parse(await readFile(join(ROOT, "create/package.json"), "utf8")).version).toBe(version);
    for (const template of ["site", "app", "library"]) {
      const { dependencies, peerDependencies, devDependencies } = JSON.parse(await readFile(join(ROOT, `create/templates/${template}/package.json`), "utf8"));
      const isPackage = template === "library";
      expect(isPackage ? [peerDependencies, devDependencies] : [dependencies], template).toSatisfy((lists: Record<string, string>[]) =>
        lists.every((list) => list["compose-typescript"] === `^${version}`));
    }
    expect(await readFile(join(ROOT, "website/content/docs/getting-started.md"), "utf8")).toContain(`"compose-typescript": "^${version}"`);
  });
});
