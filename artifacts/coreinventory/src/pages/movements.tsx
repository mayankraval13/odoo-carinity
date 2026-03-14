import { useState, useMemo } from "react";
import { useGetMovements } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { MovementTypeBadge } from "@/components/ui/badge-custom";
import { ViewToolbar } from "@/components/ViewToolbar";

export default function MovementsPage() {
  const { data, isLoading } = useGetMovements({ limit: 100 });
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const movements = data?.movements || [];

  const filtered = useMemo(() => {
    return movements.filter(m => {
      const q = search.toLowerCase();
      const matchSearch = !q || (m.productName ?? "").toLowerCase().includes(q) ||
        (m.productSku ?? "").toLowerCase().includes(q) || (m.fromLocationName ?? "").toLowerCase().includes(q) ||
        (m.toLocationName ?? "").toLowerCase().includes(q) || (m.referenceDocument ?? "").toLowerCase().includes(q);
      const matchType = !typeFilter || m.movementType === typeFilter;
      return matchSearch && matchType;
    });
  }, [movements, search, typeFilter]);

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader 
        title="Stock Move History" 
        description="The central ledger of all inventory transactions and movements."
      />

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{filtered.length} movement{filtered.length !== 1 ? "s" : ""}</p>
        <ViewToolbar
          search={search} onSearchChange={setSearch}
          statusFilter={typeFilter} onStatusFilterChange={setTypeFilter}
          statuses={["RECEIPT","DELIVERY","TRANSFER","ADJUSTMENT"]}
          filterLabel="Type" placeholder="Search movements…"
        />
      </div>

      <Card className="border-border/50 bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow className="hover:bg-transparent border-border/50">
              <TableHead>Date / Time</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Movement Type</TableHead>
              <TableHead>From Location</TableHead>
              <TableHead>To Location</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground">No stock movements found.</TableCell></TableRow>
            ) : (
              filtered.map((m) => (
                <TableRow key={m.id} className="hover:bg-black/[0.04] border-border/50">
                  <TableCell className="text-muted-foreground whitespace-nowrap">
                    {format(new Date(m.createdAt), 'MMM d, yyyy HH:mm')}
                  </TableCell>
                  <TableCell className="font-medium">{m.productName} <span className="text-xs text-muted-foreground ml-1">({m.productSku})</span></TableCell>
                  <TableCell><MovementTypeBadge type={m.movementType} /></TableCell>
                  <TableCell className="text-muted-foreground">{m.fromLocationName || "-"}</TableCell>
                  <TableCell className="text-muted-foreground">{m.toLocationName || "-"}</TableCell>
                  <TableCell className="font-mono text-muted-foreground text-xs">{m.referenceDocument || "-"}</TableCell>
                  <TableCell className={`text-right font-bold ${m.quantity > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {m.quantity > 0 ? '+' : ''}{m.quantity}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
