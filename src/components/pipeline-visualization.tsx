import { useCallback, useEffect, useState } from "react";
import {
  ReactFlow,
  type Node,
  type Edge,
  type Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  BackgroundVariant,
  addEdge,
  ConnectionLineType,
} from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";

import { PipelineStepNode } from "@/components/nodes/pipeline-step-node";
import type { Pipeline, PipelineNodeData } from "@/types/pipeline";
import { cn } from "@/lib/utils";

const elk = new ELK();

const nodeTypes = {
  pipelineStep: PipelineStepNode,
} as const;

// https://reactflow.dev/examples/layout/elkjs
// https://eclipse.dev/elk/reference.html
// ELK layout options
const elkOptions = {
  "elk.algorithm": "layered",
  "elk.layered.spacing.nodeNodeBetweenLayers": "100",
  "elk.spacing.nodeNode": "80",
  "elk.direction": "RIGHT",
  "elk.layered.nodePlacement.strategy": "INTERACTIVE",
  "elk.layered.crossingMinimization.semiInteractive": "true",
} as const;

interface PipelineVisualizationProps {
  pipeline: Pipeline;
  className?: string;
}

function convertPipelineToReactFlow(pipeline: Pipeline): {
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

async function getLayoutedElements(
  nodes: Node<PipelineNodeData>[],
  edges: Edge[]
): Promise<{ nodes: Node<PipelineNodeData>[]; edges: Edge[] }> {
  const graph = {
    id: "root",
    layoutOptions: elkOptions,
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

export function PipelineVisualization({
  pipeline,
  className = "",
}: PipelineVisualizationProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<
    Node<PipelineNodeData>
  >([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [isLayouting, setIsLayouting] = useState(false);

  const onLayout = useCallback(async () => {
    setIsLayouting(true);

    const { nodes: initialNodes, edges: initialEdges } =
      convertPipelineToReactFlow(pipeline);

    const { nodes: layoutedNodes, edges: layoutedEdges } =
      await getLayoutedElements(initialNodes, initialEdges);

    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
    setIsLayouting(false);
  }, [pipeline, setNodes, setEdges]);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      setNodes((currentNodes) =>
        currentNodes.filter((node) => node.id !== nodeId)
      );
    },
    [setNodes]
  );

  // https://reactflow.dev/learn/concepts/adding-interactivity#handling-connections
  const onConnect = useCallback(
    (connection: Connection) => {
      // Validation: prevent self-connections
      if (connection.source === connection.target) {
        console.warn("Cannot connect a node to itself");
        return;
      }

      // Validation: prevent duplicate connections
      const existingConnection = edges.find(
        (edge) =>
          edge.source === connection.source && edge.target === connection.target
      );

      if (existingConnection) {
        console.warn("Connection already exists");
        return;
      }

      // Create new edge with smooth step type and proper styling
      const newEdge: Edge = {
        ...connection,
        id: `edge-${connection.source}-${connection.target}-${Date.now()}`,
        type: "smoothstep",
        animated: false,
      };

      setEdges((currentEdges) => addEdge(newEdge, currentEdges));
    },
    [edges, setEdges]
  );

  useEffect(() => {
    onLayout();
  }, [onLayout]);

  // Determine if pipeline is running to show animated edges
  const isRunning =
    pipeline.status === "running" ||
    pipeline.steps.some((step) => step.status === "running");

  const animatedEdges = edges.map((edge) => ({
    ...edge,
    animated: isRunning,
  }));

  const nodesWithProps = nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      // Add onDelete prop to all nodes
      onDelete: handleDeleteNode,
    },
  }));

  return (
    <div>
      <div className="mb-4 p-4 bg-gray-50 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {pipeline?.name || "Pipeline"}
            </h1>
            <div className="flex items-center gap-2">
              <p className="text-sm text-gray-600">
                <span className="">Pipeline ID:</span> {pipeline?.id || "N/A"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 ">Pipeline status:</span>
              <div
                className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                  pipeline.status === "completed"
                    ? "bg-green-100 text-green-800"
                    : pipeline.status === "running"
                    ? "bg-blue-100 text-blue-800"
                    : pipeline.status === "failed"
                    ? "bg-red-100 text-red-800"
                    : pipeline.status === "cancelled"
                    ? "bg-orange-100 text-orange-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {pipeline?.status || "N/A"}
              </div>
            </div>
            <button
              onClick={onLayout}
              disabled={isLayouting}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 min-w-[110px]"
            >
              {isLayouting ? "Layouting..." : "Reset Layout"}
            </button>
          </div>
        </div>
      </div>

      <div className={cn(className, "h-[calc(100vh-120px)] w-full")}>
        <ReactFlow
          nodes={nodesWithProps}
          edges={animatedEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{
            padding: 0.1,
          }}
          minZoom={0.1}
          maxZoom={2}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionLineStyle={{
            strokeWidth: 2,
            stroke: "#94a3b8",
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color="#e5e7eb"
          />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
