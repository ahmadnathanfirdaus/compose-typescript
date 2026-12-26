import { key } from "compose-typescript";
import {
  Accordion, AccordionDetails, AccordionGroup, AccordionSummary, SvgIcon,
  Typography,
} from "compose-typescript/material";

const ARROW = "m12 15.500-6-6L7.500 8l4.500 4.500L16.500 8 18 9.500z";
const QUESTIONS = [
  ["What does it cost?", "Nothing. There is a box for the tea."],
  ["What can I bring?", "Whatever you can carry, and its plug."],
  ["What if it stays broken?", "Then you know why, and what a new part costs."],
];

const Questions = () => {
  AccordionGroup({}, () => {
    for (const [question, answer] of QUESTIONS) key(question, () => {
      Accordion(
        {
          summary: () =>
            AccordionSummary({ expandIcon: () => SvgIcon(ARROW) }, () =>
              Typography(question, { as: "h2" }),
            ),
        },
        () => AccordionDetails(() => Typography(answer)),
      );
    });
  });
};
export default Questions;
