import { createDocumentBackend } from "../../image/canvas/canvas-backend.ts";
import { JobRunner } from "./run-job.ts";

/** The same work on the page itself: for browsers without a worker, and for types of pictures that only a page can open. */
export const createPageRunner = (): JobRunner => new JobRunner(createDocumentBackend(), () => document.createElement("canvas"));
