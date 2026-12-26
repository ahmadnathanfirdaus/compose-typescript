import { Text, Typography } from "compose-typescript/ui";

export const meta = { title: "About", description: "What this website is about." };

const AboutPage = () => {
  Text("About", { as: "h1", style: Typography.headline });
  Text("This page is plain HTML after the build. Readers and search engines see it without a script.", { as: "p" });
};
export default AboutPage;
