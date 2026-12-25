import { Text, redirect } from "compose-typescript";

export const load = () => redirect("/about");
const OldPage = () => Text("never shown");
export default OldPage;
