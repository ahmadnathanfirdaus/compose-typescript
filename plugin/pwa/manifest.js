const DISPLAYS = ["standalone", "fullscreen", "minimal-ui", "browser"];
const TYPES = { svg: "image/svg+xml", png: "image/png", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg" };
/** The manifest is read before any CSS, so a color has to be a plain one. */
export const isPlainColor = (color) => /^(#[\da-f]{3,8}|(rgb|hsl|oklch|oklab)a?\([^()]*\)|[a-z]+)$/i.test(color);
const PNG_START = "89504e470d0a1a0a";

const typeOf = (src) => TYPES[src.split("?")[0].split(".").at(-1).toLowerCase()];

/**
 * Turns the `pwa` option into a web app manifest. `readPublicFile` gives a file of the public folder, or null.
 * Problems that would make the browser ignore something are errors; what only keeps the app from being installed is a warning.
 */
export const createManifest = (options, { base = "/", colors, readPublicFile }) => {
  const errors = [];
  const warnings = [];
  const address = (path, what) => {
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) errors.push(`${what} has to be a path within the site, such as "/new", not ${JSON.stringify(path)}.`);
    return base + String(path).slice(1);
  };

  const iconOf = (icon, what) => {
    const { src, purpose = "any" } = typeof icon === "string" ? { src: icon } : icon;
    let { sizes } = typeof icon === "string" ? {} : icon;
    const type = typeOf(String(src));
    if (!type) errors.push(`${what}: ${src} is not an SVG, PNG, WebP, or JPEG file.`);
    const file = /^https?:/.test(src) ? undefined : readPublicFile(src);
    if (file === null) errors.push(`${what}: ${src} is not in the public folder.`);
    if (type === "image/svg+xml") sizes ??= "any";
    if (file && type === "image/png") {
      if (file.subarray(0, 8).toString("hex") !== PNG_START) errors.push(`${what}: ${src} is not a PNG file inside.`);
      else {
        const real = `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`;
        if (sizes && sizes !== real) errors.push(`${what}: ${src} is ${real}, not ${sizes}.`);
        sizes ??= real;
      }
    }
    if (!sizes) errors.push(`${what}: ${src} needs sizes, such as "512x512".`);
    return { src: /^https?:/.test(src) ? src : address(src, what), sizes, type, purpose };
  };

  const { name, shortName, display = "standalone", icons = [], shortcuts = [], shareTarget, screenshots = [] } = options;
  if (!name) errors.push("name is missing.");
  if ((shortName ?? name ?? "").length > 12) warnings.push(`the name under the icon has room for about 12 characters. Set shortName next to "${name}".`);
  if (!DISPLAYS.includes(display)) errors.push(`display has to be one of ${DISPLAYS.join(", ")}.`);

  const color = (own, fallback, what) => {
    const value = own ?? fallback;
    if (value && isPlainColor(value)) return value;
    if (value) warnings.push(`${what} "${value}" depends on CSS, which a manifest cannot use. Set a plain color.`);
    return undefined;
  };

  const readyIcons = icons.map((icon, i) => iconOf(icon, `icons[${i}]`));
  const has = (size) => readyIcons.some((i) => i.sizes === "any" || String(i.sizes).split(" ").some((s) => parseInt(s, 10) >= size));
  if (!has(192) || !has(512)) warnings.push("browsers only offer to install an app with an icon of at least 192x192 and one of 512x512, or an SVG.");
  if (!readyIcons.some((i) => i.type === "image/png")) warnings.push("iPhones need a PNG icon of 180x180 or more. Without it the icon is a picture of the page.");
  if (readyIcons.length && !readyIcons.some((i) => i.purpose.includes("maskable"))) warnings.push('Android puts icons on a white circle unless one has purpose "maskable".');

  if (shareTarget && !(shareTarget.title || shareTarget.text || shareTarget.url)) errors.push("shareTarget needs the name of the query parameter for title, text, or url.");

  const manifest = {
    id: address(options.id ?? "/", "id"),
    name, short_name: shortName, description: options.description, lang: options.lang, dir: options.dir,
    start_url: address(options.startUrl ?? "/", "startUrl"),
    scope: base,
    display, orientation: options.orientation, categories: options.categories,
    theme_color: color(options.themeColor, colors?.light.surface, "themeColor"),
    background_color: color(options.backgroundColor, colors?.light.background, "backgroundColor"),
    icons: readyIcons,
    ...(screenshots.length && { screenshots: screenshots.map((s, i) => ({ ...iconOf(s, `screenshots[${i}]`), purpose: undefined, form_factor: s.formFactor, label: s.label })) }),
    ...(shortcuts.length && {
      shortcuts: shortcuts.map((s, i) => {
        if (!s.name) errors.push(`shortcuts[${i}] needs a name.`);
        return {
          name: s.name, short_name: s.shortName, description: s.description, url: address(s.url, `shortcuts[${i}].url`),
          ...(s.icons && { icons: s.icons.map((icon, n) => iconOf(icon, `shortcuts[${i}].icons[${n}]`)) }),
        };
      }),
    }),
    ...(shareTarget && {
      share_target: {
        action: address(shareTarget.page, "shareTarget.page"), method: "GET",
        params: { title: shareTarget.title, text: shareTarget.text, url: shareTarget.url },
      },
    }),
  };
  return { manifest: JSON.parse(JSON.stringify(manifest)), errors, warnings };
};
