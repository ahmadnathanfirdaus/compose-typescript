import { compositionLocalOf, type StepState } from "../../framework.ts";
import type { StepItem, StepperProps } from "./stepper.ts";

/** What a stepper says to everything inside. */
export interface StepperScope extends Pick<StepperProps, "colors" | "parts" | "textStyle"> {
  isVertical: boolean;
  alternativeLabel: boolean;
}
export const LocalStepper = compositionLocalOf<StepperScope>(() => {
  throw new Error("StepLabel, StepButton, StepIcon, and StepContent have to be inside a Stepper.");
});

export interface StepScope {
  step: StepItem;
  state: StepState;
  isDone: boolean;
  isWrong: boolean;
  isLast: boolean;
}
/** The step around a StepLabel or a StepContent. */
export const LocalStep = compositionLocalOf<StepScope>(() => {
  throw new Error("StepLabel, StepButton, StepIcon, and StepContent have to be inside a Stepper.");
});
