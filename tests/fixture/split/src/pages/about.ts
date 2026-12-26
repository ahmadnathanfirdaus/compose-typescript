import { Modifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import "../parts/about.css";

export const meta = { title: "About" };
const AboutPage = () => Text("about-page-text", { as: "h1", modifier: Modifier.css({ "letter-spacing": "3px" }).md((m) => m.css({ "letter-spacing": "4px" })) });
export default AboutPage;
