import composeTs from "../../../plugin/index.js";

/** Read twice by a build: for the browser, and for the bundle that writes the HTML. */
export default { plugins: [composeTs({ pwa: { name: "From a file", icons: ["/icon-192.png", "/icon-512.png"] } })] };
