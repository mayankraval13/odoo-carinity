import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  
  const colors: Record<string, string> = {
    draft: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    waiting: "bg-amber-500/15 text-amber-600 border-amber-500/30",
    ready: "bg-blue-500/15 text-blue-600 border-blue-500/30",
    done: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
    canceled: "bg-red-500/15 text-red-500 border-red-500/30",
  };

  return (
    <Badge variant="outline" className={cn("capitalize px-2.5 py-0.5 rounded-full font-medium shadow-sm", colors[s] || colors.draft)}>
      {status}
    </Badge>
  );
}

export function MovementTypeBadge({ type }: { type: string }) {
  const t = type.toUpperCase();
  
  const colors: Record<string, string> = {
    RECEIPT: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
    DELIVERY: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    TRANSFER: "bg-blue-500/15 text-blue-600 border-blue-500/30",
    ADJUSTMENT: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  };

  return (
    <Badge variant="outline" className={cn("px-2.5 py-0.5 rounded-full font-medium tracking-wide shadow-sm", colors[t] || colors.RECEIPT)}>
      {type}
    </Badge>
  );
}
