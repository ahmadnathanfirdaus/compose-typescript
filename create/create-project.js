import { cp, mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const TEMPLATES_FOLDER = join(import.meta.dirname, "templates");

/** What each template is for, in the words of the question. */
export const TEMPLATES = {
  site: "a website that is exported to HTML",
  app: "an app in the browser, with a ViewModel, layers, and tests",
};

/** npm accepts lowercase letters, digits, and a few signs. */
export const toPackageName = (folder) =>
  basename(resolve(folder)).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+|[._-]+$/g, "") || "my-app";

/** Files that take the name of the project. */
const WITH_NAME = ["package.json", "index.html", "README.md", "src/main.ts"];

/** A new repository without any code is still an empty folder. */
const isEmpty = async (folder) => (await readdir(folder).catch((error) => {
  if (error.code === "ENOENT") return [];
  throw error;
})).every((name) => name === ".git" || name === ".DS_Store");

/** Writes a template into a folder that is new or empty, and returns the name of the package. */
export const createProject = async (folder, template) => {
  if (!Object.hasOwn(TEMPLATES, template)) throw new Error(`There is no template "${template}". Choose one of: ${Object.keys(TEMPLATES).join(", ")}.`);
  if (!(await isEmpty(folder))) throw new Error(`"${folder}" already has files in it. Choose another folder.`);

  await mkdir(folder, { recursive: true });
  for (const part of ["base", template]) await cp(join(TEMPLATES_FOLDER, part), folder, { recursive: true });
  // npm leaves a file called .gitignore out of a package.
  await rename(join(folder, "_gitignore"), join(folder, ".gitignore"));

  const name = toPackageName(folder);
  for (const file of WITH_NAME) {
    const path = join(folder, file);
    await writeFile(path, (await readFile(path, "utf8")).replaceAll("{{name}}", name));
  }
  return name;
};
