import { type Node, type NodeProps, Position } from "@xyflow/react";
import { useMemo, useState } from "react";

import {
  BaseNode,
  BaseNodeContent,
  BaseNodeHeader,
  BaseNodeHeaderTitle,
} from "@/components/ui/base-node";
import { BaseHandle } from "@/components/ui/base-handle";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Pause,
  Cpu,
  HardDrive,
  Zap,
  MoreVertical,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import type { PipelineNodeData, PipelineStep } from "@/types/pipeline";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";

import duration from "dayjs/plugin/duration";

dayjs.extend(duration);

export type PipelineStepNode = Node<
  PipelineNodeData & {
    // our custom props below
    onDelete?: (nodeId: string) => void;
  }
>;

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

const statusOptions: Array<{
  value: PipelineStep["status"];
  label: string;
  icon: LucideIcon;
}> = [
  { value: "pending", label: "Pending", icon: Clock },
  { value: "running", label: "Running", icon: AlertCircle },
  { value: "completed", label: "Completed", icon: CheckCircle },
];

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

export function PipelineStepNode({ id, data }: NodeProps<PipelineStepNode>) {
  const { step, onDelete } = data;
  const [stepData, setStepData] = useState(step);
  const config = statusConfig[stepData.status];
  const StatusIcon = config.icon;

  const hasInputs = useMemo(() => true, []); // Assuming all steps can have inputs
  const hasOutputs = useMemo(() => true, []); // Assuming all steps can have outputs

  const formattedRuntime = formatRuntime(stepData.runtime);

  const handleStatusChange = (newStatus: PipelineStep["status"]) => {
    setStepData((prev) => ({
      ...prev,
      status: newStatus,
    }));
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(id);
    }
  };

  return (
    <BaseNode
      className={`${config.bgColor} ${config.borderColor} min-w-[280px] relative`}
    >
      {/* Visible input handle */}
      {hasInputs && (
        <BaseHandle
          type="target"
          position={Position.Left}
          className={cn("w-3 h-3 border-2 transition-colors")}
        />
      )}

      {/* Visible output handle */}
      {hasOutputs && (
        <BaseHandle
          type="source"
          position={Position.Right}
          className={cn("w-3 h-3 border-2 transition-colors")}
        />
      )}

      <BaseNodeHeader className="border-b">
        <div className="flex items-center gap-2 flex-1">
          <StatusIcon className={`size-4 ${config.color}`} />
          <BaseNodeHeaderTitle className="text-sm font-medium max-w-[200px]">
            {stepData.name}
          </BaseNodeHeaderTitle>
        </div>
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "text-xs px-2 py-1 rounded-full border font-medium capitalize",
              config.statusBgColor,
              config.statusColor,
              config.borderColor
            )}
          >
            {stepData.status}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="p-1 hover:bg-gray-200 rounded-sm transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="size-4 text-gray-500" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5 text-xs font-medium text-gray-500">
                Change Status
              </div>
              {statusOptions.map((option) => {
                const OptionIcon = option.icon;
                const isSelected = stepData.status === option.value;
                return (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => handleStatusChange(option.value)}
                    className={cn("cursor-pointer", isSelected && "bg-accent")}
                  >
                    <OptionIcon className="size-4" />
                    <span>{option.label}</span>
                    {isSelected && (
                      <CheckCircle className="size-3 ml-auto text-green-600" />
                    )}
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleDelete}
                className="cursor-pointer text-red-600 focus:text-red-600"
              >
                <Trash2 className="size-4" />
                <span>Delete Node</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
            <span>{stepData?.resources?.cpu || "N/A"}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <HardDrive className="size-3" />
            <span>{stepData?.resources?.memory || "N/A"}</span>
          </div>
          {stepData?.resources?.gpu && (
            <div className="flex items-center gap-1 text-xs text-gray-600">
              <Zap className="size-3" />
              <span>{stepData.resources.gpu}</span>
            </div>
          )}
        </div>

        {/* Timing Information */}
        {(stepData?.startTime || stepData?.endTime) && (
          <div className="space-y-1 text-xs text-gray-600">
            {stepData.startTime && (
              <div>
                Started:{" "}
                {dayjs(stepData.startTime).format("D MMM YYYY HH:mm:ss")}
              </div>
            )}
            {stepData.endTime && (
              <div>
                Ended: {dayjs(stepData.endTime).format("D MMM YYYY HH:mm:ss")}
              </div>
            )}
          </div>
        )}
      </BaseNodeContent>
    </BaseNode>
  );
}
