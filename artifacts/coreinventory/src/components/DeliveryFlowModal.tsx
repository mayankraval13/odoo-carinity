import {
  ReactFlow,
  type Node,
  type Edge,
  Handle,
  Position,
  Background,
  BackgroundVariant,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, Circle, XCircle, Warehouse, Truck, PackageCheck, FlaskConical, Layers, ArrowLeftRight } from "lucide-react";

type DeliveryStatus = "draft" | "waiting" | "ready" | "done" | "canceled";

interface StageNode {
  label: string;
  sublabel: string;
  icon: React.ReactNode;
}

const INTERNAL_STAGES: StageNode[] = [
  { label: "Main Store", sublabel: "Item picked from storage", icon: <Warehouse className="w-4 h-4" /> },
  { label: "Production Rack", sublabel: "Staged for preparation", icon: <Layers className="w-4 h-4" /> },
  { label: "Quality Check", sublabel: "Inspection & verification", icon: <FlaskConical className="w-4 h-4" /> },
  { label: "Delivery Rack", sublabel: "Ready for dispatch", icon: <PackageCheck className="w-4 h-4" /> },
  { label: "Courier Dispatch", sublabel: "Handed to courier", icon: <Truck className="w-4 h-4" /> },
];

const CUSTOMER_STAGES: StageNode[] = [
  { label: "Order Received", sublabel: "Order confirmed in system", icon: <Circle className="w-4 h-4" /> },
  { label: "Stock Allocated", sublabel: "Items reserved for order", icon: <PackageCheck className="w-4 h-4" /> },
  { label: "Processing", sublabel: "Order being prepared", icon: <Layers className="w-4 h-4" /> },
  { label: "Packed", sublabel: "Securely packaged", icon: <CheckCircle2 className="w-4 h-4" /> },
  { label: "Shipped", sublabel: "In transit to customer", icon: <Truck className="w-4 h-4" /> },
];

function getActiveStage(status: DeliveryStatus): number {
  switch (status) {
    case "draft":    return 0;
    case "waiting":  return 1;
    case "ready":    return 3;
    case "done":     return 4;
    case "canceled": return -1;
    default:         return 0;
  }
}

function FlowStageNode({ data }: { data: any }) {
  const { label, sublabel, icon, state } = data;

  const stateStyles: Record<string, string> = {
    completed: "bg-emerald-500/20 border-emerald-500/60 text-emerald-300",
    active:    "bg-blue-500/20 border-blue-500 text-blue-200 shadow-lg shadow-blue-500/20",
    pending:   "bg-black/[0.04] border-border text-muted-foreground",
    canceled:  "bg-red-500/10 border-red-500/30 text-red-500/60",
  };

  const dotStyles: Record<string, string> = {
    completed: "bg-emerald-500",
    active:    "bg-blue-400 ring-4 ring-blue-500/30",
    pending:   "bg-black/[0.08]",
    canceled:  "bg-red-400/40",
  };

  return (
    <div className={`relative flex items-center gap-3 px-4 py-3 rounded-xl border w-56 transition-all ${stateStyles[state] || stateStyles.pending}`}>
      <Handle type="target" position={Position.Top} className="!bg-transparent !border-0 !w-0 !h-0" />
      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotStyles[state] || dotStyles.pending}`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 font-semibold text-sm leading-tight">
          {icon}
          <span>{label}</span>
          {state === "completed" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-auto shrink-0" />}
          {state === "canceled" && <XCircle className="w-3.5 h-3.5 text-red-500/60 ml-auto shrink-0" />}
        </div>
        <p className="text-xs opacity-70 mt-0.5 truncate">{sublabel}</p>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-transparent !border-0 !w-0 !h-0" />
    </div>
  );
}

const nodeTypes = { stageNode: FlowStageNode };

function buildFlow(stages: StageNode[], status: DeliveryStatus) {
  const active = getActiveStage(status);
  const canceled = status === "canceled";

  const nodes: Node[] = stages.map((s, i) => {
    let state: "completed" | "active" | "pending" | "canceled";
    if (canceled) state = "canceled";
    else if (i < active) state = "completed";
    else if (i === active) state = "active";
    else state = "pending";

    return {
      id: `node-${i}`,
      type: "stageNode",
      position: { x: 60, y: i * 115 },
      data: { ...s, state },
      draggable: false,
      selectable: false,
    };
  });

  const edges: Edge[] = stages.slice(0, -1).map((_, i) => {
    const isDone = getActiveStage(status) > i && !canceled;
    return {
      id: `edge-${i}`,
      source: `node-${i}`,
      target: `node-${i + 1}`,
      style: {
        stroke: isDone ? "#10b981" : canceled ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.1)",
        strokeWidth: 2,
        strokeDasharray: isDone ? "0" : "5,4",
      },
      animated: !canceled && getActiveStage(status) === i + 1,
    };
  });

  return { nodes, edges };
}

interface DeliveryFlowModalProps {
  open: boolean;
  onClose: () => void;
  delivery: {
    id: number;
    status: DeliveryStatus;
    referenceDocument?: string | null;
    warehouseName?: string | null;
    customerName?: string | null;
    toWarehouseName?: string | null;
    scheduledDate?: string | null;
  };
}

export function DeliveryFlowModal({ open, onClose, delivery }: DeliveryFlowModalProps) {
  const isWarehouseToWarehouse = !delivery.customerName;
  const stages = isWarehouseToWarehouse ? INTERNAL_STAGES : CUSTOMER_STAGES;
  const flow = buildFlow(stages, delivery.status);

  const flowTypeLabel = isWarehouseToWarehouse ? "Internal Rack Flow" : "Customer Progress";
  const flowTypeDescription = isWarehouseToWarehouse
    ? "Internal warehouse movement between locations."
    : "Customer-facing order progress stages.";

  const toLabel = isWarehouseToWarehouse
    ? delivery.toWarehouseName
    : delivery.customerName;

  const statusLabel: Record<DeliveryStatus, string> = {
    draft:    "Draft",
    waiting:  "Waiting",
    ready:    "Ready",
    done:     "Done",
    canceled: "Canceled",
  };

  const statusColor: Record<DeliveryStatus, string> = {
    draft:    "text-slate-400",
    waiting:  "text-yellow-400",
    ready:    "text-blue-600",
    done:     "text-emerald-600",
    canceled: "text-red-500",
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl glass-panel border-border p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/50 bg-secondary/20">
          <DialogTitle className="flex items-center gap-3">
            {isWarehouseToWarehouse
              ? <ArrowLeftRight className="w-5 h-5 text-primary" />
              : <Truck className="w-5 h-5 text-primary" />
            }
            <div className="flex flex-col">
              <span>Delivery #{delivery.id} — {flowTypeLabel}</span>
              <span className="text-xs font-normal text-muted-foreground mt-0.5">{flowTypeDescription}</span>
            </div>
            <span className={`ml-auto text-sm font-medium ${statusColor[delivery.status]}`}>
              ● {statusLabel[delivery.status]}
            </span>
          </DialogTitle>
          <div className="flex gap-6 text-xs text-muted-foreground mt-2">
            {delivery.referenceDocument && (
              <span>Ref: <span className="text-foreground">{delivery.referenceDocument}</span></span>
            )}
            {delivery.warehouseName && (
              <span>From: <span className="text-foreground">{delivery.warehouseName}</span></span>
            )}
            {toLabel && (
              <span>To: <span className="text-foreground">{toLabel}</span></span>
            )}
            {delivery.scheduledDate && (
              <span>Scheduled: <span className="text-foreground">{delivery.scheduledDate}</span></span>
            )}
          </div>
        </DialogHeader>

        <div style={{ height: 580 }} className="w-full">
          <ReactFlow
            nodes={flow.nodes}
            edges={flow.edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.25 }}
            proOptions={{ hideAttribution: true }}
            zoomOnScroll={false}
            panOnDrag={false}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="rgba(255,255,255,0.04)" />
          </ReactFlow>
        </div>
      </DialogContent>
    </Dialog>
  );
}
