import { type Node, type NodeProps, Position } from "@xyflow/react";
import { useMemo } from "react";

import {
  BaseNode,
  BaseNodeContent,
  BaseNodeFooter,
  BaseNodeHeader,
  BaseNodeHeaderTitle,
} from "@/components/base-node";
import { BaseHandle } from "@/components/base-handle";

import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Pause,
  Cpu,
  HardDrive,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { PipelineNodeData, PipelineStep } from "@/types/pipeline";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";

import duration from "dayjs/plugin/duration";

dayjs.extend(duration);

export type PipelineStepNode = Node<PipelineNodeData>;

const statusConfig = {
  pending: {
    icon: Clock,
    color: "text-gray-500",
    bgColor: "bg-gray-100",
    statusBgColor: "bg-gray-200",
    statusColor: "text-gray-700",
    borderColor: "border-gray-300",
  },
  running: {
    icon: AlertCircle,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    statusBgColor: "bg-blue-100",
    statusColor: "text-blue-900",
    borderColor: "border-blue-200",
  },
  completed: {
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-50",
    statusBgColor: "bg-green-200",
    statusColor: "text-green-800",
    borderColor: "border-green-300",
  },
  failed: {
    icon: XCircle,
    color: "text-red-600",
    bgColor: "bg-red-50",
    statusBgColor: "bg-red-200",
    statusColor: "text-red-800",
    borderColor: "border-red-300",
  },
  cancelled: {
    icon: Pause,
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    statusBgColor: "bg-orange-200",
    statusColor: "text-orange-800",
    borderColor: "border-orange-300",
  },
} as const satisfies Record<
  PipelineStep["status"],
  {
    icon: LucideIcon;
    color: string;
    bgColor: string;
    statusBgColor: string;
    statusColor: string;
    borderColor: string;
  }
>;

function formatRuntime(runtime: number | null): string {
  if (!runtime) return "N/A";

  const duration = dayjs.duration(runtime, "seconds");

  if (runtime < 60) {
    return `${runtime}s`;
  }

  if (runtime < 3600) {
    return `${duration.minutes()}m ${duration.seconds()}s`;
  }

  return `${duration.hours()}h ${duration.minutes()}m`;
}

export function PipelineStepNode({ data }: NodeProps<PipelineStepNode>) {
  const { step } = data;
  const config = statusConfig[step.status];
  const StatusIcon = config.icon;

  const hasInputs = useMemo(() => true, []); // Assuming all steps can have inputs
  const hasOutputs = useMemo(() => true, []); // Assuming all steps can have outputs

  const formattedRuntime = formatRuntime(step.runtime);

  return (
    <BaseNode
      className={`${config.bgColor} ${config.borderColor} min-w-[280px] relative`}
    >
      {/* Invisible input handle */}
      {hasInputs && (
        <BaseHandle
          type="target"
          position={Position.Left}
          className="opacity-0 w-2 h-2"
        />
      )}

      {/* Invisible output handle */}
      {hasOutputs && (
        <BaseHandle
          type="source"
          position={Position.Right}
          className="opacity-0 w-2 h-2"
        />
      )}

      <BaseNodeHeader className="border-b">
        <div className="flex items-center gap-2 flex-1">
          <StatusIcon className={`size-4 ${config.color}`} />
          <BaseNodeHeaderTitle className="text-sm font-medium">
            {step.name}
          </BaseNodeHeaderTitle>
        </div>
        <div
          className={cn(
            "text-xs px-2 py-1 rounded-full border font-medium capitalize",
            config.statusBgColor,
            config.statusColor,
            config.borderColor
          )}
        >
          {step.status}
        </div>
      </BaseNodeHeader>

      <BaseNodeContent className="space-y-3">
        {/* Runtime Information */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-gray-600">Runtime:</span>
          <span className="font-mono tabular-nums">{formattedRuntime}</span>
        </div>

        {/* Resource Information */}
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <Cpu className="size-3" />
            <span>{step.resources.cpu}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <HardDrive className="size-3" />
            <span>{step.resources.memory}</span>
          </div>
          {step.resources.gpu && (
            <div className="flex items-center gap-1 text-xs text-gray-600">
              <Zap className="size-3" />
              <span>{step.resources.gpu}</span>
            </div>
          )}
        </div>

        {/* Timing Information */}
        {(step.startTime || step.endTime) && (
          <div className="space-y-1 text-xs text-gray-600">
            {step.startTime && (
              <div>
                Started: {dayjs(step.startTime).format("D MMM YYYY HH:mm:ss")}
              </div>
            )}
            {step.endTime && (
              <div>
                Ended: {dayjs(step.endTime).format("D MMM YYYY HH:mm:ss")}
              </div>
            )}
          </div>
        )}
      </BaseNodeContent>
    </BaseNode>
  );
}
