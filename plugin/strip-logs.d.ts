import type { Plugin, Rolldown } from "vite";

export declare const stripLogCalls: (code: string, ast: Rolldown.ESTree.Program) => { code: string; map: unknown } | null;
export declare const stripLogs: (options?: { keep?: boolean }) => Plugin;
