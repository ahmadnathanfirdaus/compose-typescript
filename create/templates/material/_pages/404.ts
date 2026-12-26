import { Link, Typography } from "compose-typescript/material";

export const meta = { title: "Page not found" };

const NotFoundPage = () => {
  Typography("Page not found", { variant: "h4", as: "h1", gutterBottom: true });
  Link({ href: "/" }, () => Typography("Go to the first page"));
};
export default NotFoundPage;
