import { BasicAccordion } from "compose-typescript";
import { Accordion, Text } from "compose-typescript/ui";

const Questions = () => {
  BasicAccordion({}, () => {
    Accordion({ title: "Can I bring a bicycle?", initiallyOpen: true }, () =>
      Text("Yes, on every ferry. It costs nothing."),
    );
    Accordion({ title: "Are there seats outside?" }, () =>
      Text("On the upper deck."),
    );
    Accordion({ title: "What happens in a storm?" }, () =>
      Text("The ferry waits, and your ticket stays valid."),
    );
  });
};
export default Questions;
