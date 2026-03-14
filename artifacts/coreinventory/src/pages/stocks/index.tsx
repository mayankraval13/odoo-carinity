import { useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { ViewToolbar } from "@/components/ViewToolbar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { useGetWarehouses } from "@workspace/api-client-react";
import { Package2, TrendingUp, AlertTriangle, Warehouse, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";

interface StockItem {
  id: number;
  name: string;
  sku: string;
  category: string | null;
  unitOfMeasure: string;
  costPrice: number | null;
  available: number;
  reserved: number;
  freeToUse: number;
}

function useGetStocks(warehouseId: number | null) {
  return useQuery<StockItem[]>({
    queryKey: ["stocks", warehouseId],
    queryFn: async () => {
      const res = await fetch(`/api/stocks?warehouseId=${warehouseId}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to fetch stocks");
      }
      return res.json();
    },
    enabled: !!warehouseId,
  });
}

export default function StocksPage() {
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const { data: warehouses, isLoading: warehousesLoading } = useGetWarehouses();
  const { data: stocks, isLoading: stocksLoading } = useGetStocks(selectedWarehouseId);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const selectedWarehouse = warehouses?.find(w => w.id === selectedWarehouseId);

  const categories = useMemo(
    () => Array.from(new Set((stocks ?? []).map(s => s.category ?? "").filter(Boolean))).sort(),
    [stocks]
  );

  const filtered = useMemo(() => {
    if (!stocks) return [];
    return stocks.filter(s => {
      const matchSearch =
        !search ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.sku.toLowerCase().includes(search.toLowerCase()) ||
        (s.category ?? "").toLowerCase().includes(search.toLowerCase());
      const matchCat = !categoryFilter || s.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [stocks, search, categoryFilter]);

  const totalAvailable = useMemo(() => filtered.reduce((a, s) => a + s.available, 0), [filtered]);
  const totalFree = useMemo(() => filtered.reduce((a, s) => a + s.freeToUse, 0), [filtered]);
  const lowStockCount = useMemo(() => filtered.filter(s => s.available > 0 && s.available <= 10).length, [filtered]);
  const totalValue = useMemo(
    () => filtered.reduce((a, s) => a + (s.costPrice ?? 0) * s.available, 0),
    [filtered]
  );

  if (warehousesLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader
        title="Stock Overview"
        description="Select a warehouse to view its real-time inventory levels."
      />

      {/* Warehouse Selector */}
      <Card className="border-border/50 bg-card p-5 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Warehouse className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm">Warehouse</p>
              <p className="text-xs text-muted-foreground">Select to view stocks</p>
            </div>
          </div>

          <div className="flex-1 max-w-xs">
            <Select
              value={selectedWarehouseId?.toString() ?? ""}
              onValueChange={v => {
                setSelectedWarehouseId(Number(v));
                setSearch("");
                setCategoryFilter("");
              }}
            >
              <SelectTrigger className="border-border bg-background">
                <SelectValue placeholder="Choose a warehouse…" />
              </SelectTrigger>
              <SelectContent>
                {warehouses?.map(w => (
                  <SelectItem key={w.id} value={w.id.toString()}>
                    <span className="flex items-center gap-2">
                      <Warehouse className="w-3.5 h-3.5 text-muted-foreground" />
                      {w.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedWarehouse && (
            <div className="text-sm text-muted-foreground">
              Showing stock for <span className="font-semibold text-foreground">{selectedWarehouse.name}</span>
            </div>
          )}
        </div>
      </Card>

      <AnimatePresence>
        {!selectedWarehouseId && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-secondary/60 border border-border flex items-center justify-center mb-4">
              <Warehouse className="w-7 h-7 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Select a Warehouse</h3>
            <p className="text-muted-foreground text-sm max-w-xs">
              Choose a warehouse above to see the available and free-to-use inventory at that location.
            </p>
          </motion.div>
        )}

        {selectedWarehouseId && (
          <motion.div
            key={selectedWarehouseId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {stocksLoading ? (
              <FullPageLoader />
            ) : (
              <>
                {/* KPI strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {[
                    { label: "Products in Stock", value: filtered.length, icon: Package2, color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
                    { label: "Total Available", value: totalAvailable.toLocaleString(), icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
                    { label: "Free to Use", value: totalFree.toLocaleString(), icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
                    { label: "Low Stock Items", value: lowStockCount, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200" },
                  ].map(kpi => (
                    <Card key={kpi.label} className={`border ${kpi.border} bg-card p-4`}>
                      <div className={`inline-flex p-2 rounded-lg ${kpi.bg} mb-2`}>
                        <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                      </div>
                      <p className="text-2xl font-display font-bold">{kpi.value}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{kpi.label}</p>
                    </Card>
                  ))}
                </div>

                {/* Toolbar */}
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-muted-foreground">{filtered.length} product{filtered.length !== 1 ? "s" : ""}</p>
                  <ViewToolbar
                    search={search} onSearchChange={setSearch}
                    statusFilter={categoryFilter} onStatusFilterChange={setCategoryFilter}
                    statuses={categories} filterLabel="Category"
                    placeholder="Search product or SKU…"
                    showKanban={false}
                  />
                </div>

                <Card className="border-border/50 bg-card overflow-hidden">
                  <Table>
                    <TableHeader className="bg-secondary/30">
                      <TableRow className="hover:bg-transparent border-border/50">
                        <TableHead>Product</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Unit</TableHead>
                        <TableHead className="text-right">Cost / Unit</TableHead>
                        <TableHead className="text-right">Available</TableHead>
                        <TableHead className="text-right">Reserved</TableHead>
                        <TableHead className="text-right">Free to Use</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                            {stocks?.length === 0
                              ? `No stock found in ${selectedWarehouse?.name ?? "this warehouse"}. Try receiving products here first.`
                              : "No results match your search."}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filtered.map(s => {
                          const isLow = s.available > 0 && s.available <= 10;
                          const isOut = s.available <= 0;
                          return (
                            <TableRow key={s.id} className="hover:bg-black/[0.04] border-border/50">
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                                    <Package2 className="w-3.5 h-3.5 text-primary/70" />
                                  </div>
                                  <span className="font-medium">{s.name}</span>
                                </div>
                              </TableCell>
                              <TableCell className="font-mono text-xs text-muted-foreground">{s.sku}</TableCell>
                              <TableCell>
                                {s.category ? (
                                  <span className="px-2 py-0.5 rounded-md bg-secondary text-xs">{s.category}</span>
                                ) : (
                                  <span className="text-muted-foreground text-xs">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">{s.unitOfMeasure}</TableCell>
                              <TableCell className="text-right">
                                {s.costPrice != null ? (
                                  <span className="font-medium tabular-nums">${s.costPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                ) : (
                                  <span className="text-muted-foreground text-xs">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className={`font-bold tabular-nums ${isOut ? "text-red-500" : isLow ? "text-amber-600" : "text-emerald-600"}`}>
                                  {s.available.toLocaleString()}
                                </span>
                                {isLow && !isOut && <span className="ml-1.5 text-[10px] text-amber-600 font-semibold">LOW</span>}
                                {isOut && <span className="ml-1.5 text-[10px] text-red-500 font-semibold">OUT</span>}
                              </TableCell>
                              <TableCell className="text-right">
                                {s.reserved > 0 ? (
                                  <span className="text-amber-600 tabular-nums text-sm font-medium">{s.reserved.toLocaleString()}</span>
                                ) : (
                                  <span className="text-muted-foreground text-sm">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className={`font-semibold tabular-nums ${s.freeToUse <= 0 ? "text-muted-foreground" : "text-foreground"}`}>
                                  {s.freeToUse.toLocaleString()}
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </Card>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
