import { Accordion, Button, Card, ComposeUiTheme, IconButton, Text } from "compose-typescript/ui";

const Home = () => {
  Text("Orders", { as: "h1" });
  Card({}, () => Button({ loading: false }, () => Text("Save")));
  ComposeUiTheme({ mode: "dark" }, () => Accordion({ title: "More" }, () => IconButton({ contentDescription: "Delete" }, () => Text("x"))));
};
export default Home;
