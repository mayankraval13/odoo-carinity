import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useGetAdjustments } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/badge-custom";
import { ArrowRight, CalendarDays, StickyNote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { ViewToolbar } from "@/components/ViewToolbar";
import { KanbanBoard, KANBAN_STATUS_COLUMNS } from "@/components/KanbanBoard";

export default function AdjustmentsPage() {
  const { data: adjustments, isLoading } = useGetAdjustments();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  const filtered = useMemo(() => {
    if (!adjustments) return [];
    return adjustments.filter(a => {
      const q = search.toLowerCase();
      const matchSearch = !q || (a.notes ?? "").toLowerCase().includes(q) || String(a.id).includes(q) ||
        (a.referenceDocument ?? "").toLowerCase().includes(q);
      const matchStatus = !statusFilter || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [adjustments, search, statusFilter]);

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader 
        title="Inventory Adjustments" 
        description="View records of discrepancies, audits, or inventory corrections."
      />

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{filtered.length} adjustment{filtered.length !== 1 ? "s" : ""}</p>
        <ViewToolbar
          search={search} onSearchChange={setSearch}
          statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
          viewMode={viewMode} onViewModeChange={setViewMode}
          showKanban statuses={["draft","waiting","ready","done","canceled"]}
          placeholder="Search adjustments…"
        />
      </div>

      {viewMode === "kanban" ? (
        <KanbanBoard
          items={filtered}
          columns={KANBAN_STATUS_COLUMNS}
          statusKey="status"
          emptyMessage="No adjustments"
          renderCard={a => (
            <Link href={`/operations/adjustments/${a.id}`}>
              <div className="bg-card border border-border/50 rounded-xl p-3 hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer group">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs text-muted-foreground">#{a.id}</span>
                  <StatusBadge status={a.status} />
                </div>
                <div className="space-y-1">
                  {a.notes && (
                    <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <StickyNote className="w-3 h-3 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{a.notes}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="w-3 h-3" />{format(new Date(a.createdAt), 'MMM d, yyyy')}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-border/30 flex justify-end">
                  <ArrowRight className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </Link>
          )}
        />
      ) : (
        <Card className="border-border/50 bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">No adjustments found.</TableCell></TableRow>
              ) : (
                filtered.map(a => (
                  <TableRow key={a.id} className="hover:bg-black/[0.04] border-border/50">
                    <TableCell className="font-mono text-muted-foreground">#{a.id}</TableCell>
                    <TableCell>{format(new Date(a.createdAt), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-medium text-muted-foreground max-w-xs truncate">{a.notes || "-"}</TableCell>
                    <TableCell><StatusBadge status={a.status} /></TableCell>
                    <TableCell className="text-right">
                      <Link href={`/operations/adjustments/${a.id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium h-9 px-3 hover:bg-primary/20 text-primary transition-colors">
                        Open <ArrowRight className="w-4 h-4 ml-2" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
