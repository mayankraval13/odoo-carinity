import { useState, useRef, useEffect } from "react";
import { Search, Filter, LayoutList, Columns3, X, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface ViewToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
  viewMode?: "list" | "kanban";
  onViewModeChange?: (v: "list" | "kanban") => void;
  showKanban?: boolean;
  statuses?: string[];
  filterLabel?: string;
  placeholder?: string;
  extraFilters?: React.ReactNode;
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  waiting: "Waiting",
  ready: "Ready",
  done: "Done",
  canceled: "Canceled",
  RECEIPT: "Receipt",
  DELIVERY: "Delivery",
  TRANSFER: "Transfer",
  ADJUSTMENT: "Adjustment",
};

export function ViewToolbar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  viewMode = "list",
  onViewModeChange,
  showKanban = false,
  statuses = [],
  filterLabel = "Status",
  placeholder = "Search…",
  extraFilters,
}: ViewToolbarProps) {
  const [searchOpen, setSearchOpen] = useState(!!search);
  const [filterOpen, setFilterOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const activeFilterCount = (statusFilter ? 1 : 0);

  return (
    <div className="flex items-center gap-2">
      {/* Search */}
      <div className="flex items-center gap-1">
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 200, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={e => onSearchChange(e.target.value)}
                  placeholder={placeholder}
                  className="w-full h-9 pl-8 pr-8 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground/50"
                />
                {search && (
                  <button
                    onClick={() => onSearchChange("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={() => { setSearchOpen(v => !v); if (searchOpen) onSearchChange(""); }}
          className={cn(
            "h-9 w-9 flex items-center justify-center rounded-lg border border-border transition-colors",
            searchOpen || search ? "bg-primary/15 border-primary/30 text-primary" : "bg-background text-muted-foreground hover:text-foreground hover:bg-black/[0.06]"
          )}
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>
      </div>

      {/* Filter */}
      {statuses.length > 0 && (
        <div ref={filterRef} className="relative">
          <button
            onClick={() => setFilterOpen(v => !v)}
            className={cn(
              "h-9 px-3 flex items-center gap-1.5 rounded-lg border border-border text-sm transition-colors",
              activeFilterCount > 0 || filterOpen
                ? "bg-primary/15 border-primary/30 text-primary"
                : "bg-background text-muted-foreground hover:text-foreground hover:bg-black/[0.06]"
            )}
            title="Filter"
          >
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{filterLabel}</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className={cn("w-3 h-3 transition-transform", filterOpen && "rotate-180")} />
          </button>

          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-1 z-50 min-w-[160px] bg-card border border-border rounded-xl shadow-2xl shadow-gray-200/80 p-1.5 overflow-hidden"
              >
                <button
                  onClick={() => { onStatusFilterChange(""); setFilterOpen(false); }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors",
                    !statusFilter ? "bg-primary/15 text-primary font-medium" : "text-muted-foreground hover:bg-black/[0.06] hover:text-foreground"
                  )}
                >
                  All
                </button>
                {statuses.map(s => (
                  <button
                    key={s}
                    onClick={() => { onStatusFilterChange(s); setFilterOpen(false); }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors",
                      statusFilter === s ? "bg-primary/15 text-primary font-medium" : "text-muted-foreground hover:bg-black/[0.06] hover:text-foreground"
                    )}
                  >
                    {STATUS_LABELS[s] ?? s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
                {extraFilters}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Kanban / List toggle */}
      {showKanban && onViewModeChange && (
        <div className="flex items-center rounded-lg border border-border overflow-hidden h-9">
          <button
            onClick={() => onViewModeChange("list")}
            className={cn(
              "h-full px-2.5 flex items-center transition-colors",
              viewMode === "list" ? "bg-primary/15 text-primary" : "bg-background text-muted-foreground hover:text-foreground"
            )}
            title="List view"
          >
            <LayoutList className="w-4 h-4" />
          </button>
          <button
            onClick={() => onViewModeChange("kanban")}
            className={cn(
              "h-full px-2.5 flex items-center transition-colors border-l border-border",
              viewMode === "kanban" ? "bg-primary/15 text-primary" : "bg-background text-muted-foreground hover:text-foreground"
            )}
            title="Kanban view"
          >
            <Columns3 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
