import { Typography } from "compose-typescript/material";

export const meta = { title: "About", description: "What this website is about." };

const AboutPage = () => {
  Typography("About", { variant: "h4", as: "h1" });
  Typography("This page is plain HTML after the build. Readers and search engines see it without a script.");
};
export default AboutPage;
