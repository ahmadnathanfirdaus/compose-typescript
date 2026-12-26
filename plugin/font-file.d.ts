import type { FontMetrics } from "../src/style/theme/fonts.ts";

export declare const readFontFile: (file: Uint8Array) => { weight: string; style: "normal" | "italic"; metrics: FontMetrics };
