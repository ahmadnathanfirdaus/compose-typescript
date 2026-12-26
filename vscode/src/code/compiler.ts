/**
 * What the framework itself knows about composables. The color in the editor, the hints, and the Vite plugin have to agree, so
 * nothing of this is written twice.
 */
import { checkComposables as check } from "../../../plugin/checks/index.js";
import {
  findComposableCalls as findCalls, isComposableName as isComposable, isValueReturning as returnsValue,
} from "../../../plugin/transform-composables.js";
import { analyzeScopes as analyze } from "../../../plugin/scopes.js";
import type { Edit } from "./edits.ts";
import type { Node } from "./tree.ts";

/** One mistake, with what to do about it. */
export interface Report {
  rule: string;
  start: number;
  end: number;
  message: string;
  help: string;
  /** The part to underline. */
  name: { start: number; end: number };
  /** Each changes what the code does, so a person has to choose it. */
  fixes: { title: string; edits: Edit[] }[];
}
/** A name that a function takes from around it. */
export interface Capture {
  binding: { name: string; kind: string; reassigned: boolean };
}

export const checkComposables = check as unknown as (ast: Node, code: string) => Report[];
export const findComposableCalls = findCalls as unknown as (ast: Node) => Node[];
export const isComposableName = isComposable as (name: string) => boolean;
export const isValueReturning = returnsValue as (name: string) => boolean;
export const analyzeScopes = analyze as unknown as (ast: Node) => { usesEval: boolean; capturesOf: (fn: Node) => Capture[] };
