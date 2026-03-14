import { ReactNode } from "react";
import { motion } from "framer-motion";

interface Column {
  key: string;
  label: string;
  color: string;
  dotColor: string;
}

interface KanbanBoardProps<T> {
  items: T[];
  columns: Column[];
  statusKey: keyof T;
  renderCard: (item: T) => ReactNode;
  emptyMessage?: string;
}

export const KANBAN_STATUS_COLUMNS: Column[] = [
  { key: "draft",    label: "Draft",    color: "border-slate-500/30 bg-slate-500/5",   dotColor: "bg-slate-400" },
  { key: "waiting",  label: "Waiting",  color: "border-amber-500/30 bg-amber-500/5",   dotColor: "bg-amber-400" },
  { key: "ready",    label: "Ready",    color: "border-blue-500/30 bg-blue-500/5",     dotColor: "bg-blue-400" },
  { key: "done",     label: "Done",     color: "border-emerald-500/30 bg-emerald-500/5", dotColor: "bg-emerald-400" },
  { key: "canceled", label: "Canceled", color: "border-red-500/30 bg-red-500/5",       dotColor: "bg-red-400" },
];

export function KanbanBoard<T>({ items, columns, statusKey, renderCard, emptyMessage = "No items" }: KanbanBoardProps<T>) {
  const cols = columns.filter(col => {
    const count = items.filter(i => String(i[statusKey]) === col.key).length;
    // Always show all columns except canceled if empty
    return col.key !== "canceled" || count > 0;
  });

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[400px]">
      {cols.map(col => {
        const colItems = items.filter(i => String(i[statusKey]) === col.key);
        return (
          <div key={col.key} className="flex-shrink-0 w-72">
            {/* Column header */}
            <div className={`flex items-center gap-2 px-3 py-2 mb-3 rounded-xl border ${col.color}`}>
              <div className={`w-2 h-2 rounded-full ${col.dotColor}`} />
              <span className="font-semibold text-sm">{col.label}</span>
              <span className="ml-auto text-xs font-bold text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-md">
                {colItems.length}
              </span>
            </div>

            {/* Cards */}
            <div className="space-y-2">
              {colItems.length === 0 ? (
                <div className="text-center text-muted-foreground text-xs py-8 border border-dashed border-border/40 rounded-xl">
                  {emptyMessage}
                </div>
              ) : (
                colItems.map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    {renderCard(item)}
                  </motion.div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
