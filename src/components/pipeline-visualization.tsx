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
  type FitViewOptions,
} from "@xyflow/react";

import { PipelineStepNode } from "@/components/pipeline-step-node";
import type { Pipeline, PipelineNodeData } from "@/types/pipeline";
import {
  cn,
  convertPipelineToReactFlow,
  getLayoutedElements,
} from "@/lib/utils";
import type { CSSProperties } from "react";

const nodeTypes = {
  pipelineStep: PipelineStepNode,
} as const;

const fitViewOptions = {
  padding: 0.1,
} as const satisfies FitViewOptions;

const connectionLineStyle = {
  strokeWidth: 2,
  stroke: "#94a3b8",
} as const satisfies CSSProperties;

interface PipelineVisualizationProps {
  pipeline: Pipeline;
  className?: string;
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

  const initializeLayout = useCallback(async () => {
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
    initializeLayout();
  }, [initializeLayout]);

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
      <div className="p-4 bg-gray-50 border-b">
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
              onClick={initializeLayout}
              disabled={isLayouting}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 min-w-[110px]"
            >
              {isLayouting ? "Loading..." : "Reset Layout"}
            </button>
          </div>
        </div>
      </div>

      {/** Header height is 81px, so we subtract it from the height of the viewport */}
      <div className={cn(className, "h-[calc(100vh-81px)] w-full")}>
        <ReactFlow
          nodes={nodesWithProps}
          edges={animatedEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={fitViewOptions}
          minZoom={0.1}
          maxZoom={2}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionLineStyle={connectionLineStyle}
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
