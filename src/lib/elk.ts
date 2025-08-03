import ELK from "elkjs/lib/elk.bundled.js";

export const elk = new ELK();

// https://reactflow.dev/examples/layout/elkjs
// https://eclipse.dev/elk/reference.html
// ELK layout options
export const ELK_LAYOUT_OPTIONS = {
  "elk.algorithm": "layered",
  "elk.layered.spacing.nodeNodeBetweenLayers": "100",
  "elk.spacing.nodeNode": "80",
  "elk.direction": "RIGHT",
  "elk.layered.nodePlacement.strategy": "INTERACTIVE",
  "elk.layered.crossingMinimization.semiInteractive": "true",
} as const;
