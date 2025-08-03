import { type Edge, type Node } from "@xyflow/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import type { Pipeline, PipelineNodeData } from "@/types/pipeline";
import { elk, ELK_LAYOUT_OPTIONS } from "./elk";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Converts a pipeline to a format that can be used by React Flow.
 */
export function convertPipelineToReactFlow(pipeline: Pipeline): {
  nodes: Node<PipelineNodeData>[];
  edges: Edge[];
} {
  const nodes: Node<PipelineNodeData>[] = pipeline.steps.map((step) => ({
    id: step.id,
    type: "pipelineStep",
    data: { step },
    position: { x: 0, y: 0 }, // Will be calculated by ELK
  }));

  const edges: Edge[] = pipeline.dependencies.map((dep, index) => ({
    id: `edge-${dep.source}-${dep.target}-${index}`,
    source: dep.source,
    target: dep.target,
    type: "smoothstep",
    animated: false,
  }));

  return { nodes, edges };
}

/**
 * Layout the nodes and edges using ELK.
 * https://eclipse.dev/elk/reference.html
 */
export async function getLayoutedElements(
  nodes: Node<PipelineNodeData>[],
  edges: Edge[]
): Promise<{ nodes: Node<PipelineNodeData>[]; edges: Edge[] }> {
  const graph = {
    id: "root",
    layoutOptions: ELK_LAYOUT_OPTIONS,
    children: nodes.map((node) => ({
      id: node.id,
      width: 300, // Approximate width of our pipeline step nodes
      height: 200, // Approximate height of our pipeline step nodes
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  };

  try {
    const layoutedGraph = await elk.layout(graph);

    const layoutedNodes = nodes.map((node) => {
      const layoutedNode = layoutedGraph.children?.find(
        (n) => n.id === node.id
      );
      return {
        ...node,
        position: {
          x: layoutedNode?.x ?? 0,
          y: layoutedNode?.y ?? 0,
        },
      };
    });

    return { nodes: layoutedNodes, edges };
  } catch (error) {
    console.error("Error during layout:", error);
    return { nodes, edges };
  }
}
