import { BasicText } from "compose-typescript";
import { theme } from "../theme.ts";

export const meta = { title: "About", description: "What this website is about." };

const AboutPage = () => {
  BasicText("About", { as: "h1", style: theme.text.title });
  BasicText("This page is plain HTML after the build. Readers and search engines see it without a script.", { as: "p" });
};
export default AboutPage;
