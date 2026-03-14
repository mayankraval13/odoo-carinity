import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetReceipts, useCreateReceipt, useGetWarehouses, useGetSuppliers, useGetProducts, getGetReceiptsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/ui/badge-custom";
import { useToast } from "@/hooks/use-toast";
import { Plus, ArrowRight, Trash2, Warehouse, CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { ViewToolbar } from "@/components/ViewToolbar";
import { KanbanBoard, KANBAN_STATUS_COLUMNS } from "@/components/KanbanBoard";

const schema = z.object({
  supplierId: z.coerce.number().optional().nullable(),
  warehouseId: z.coerce.number().min(1, "Warehouse is required"),
  referenceDocument: z.string().optional(),
  lines: z.array(z.object({
    productId: z.coerce.number().min(1, "Product is required"),
    quantity: z.coerce.number().min(0.01, "Quantity must be > 0")
  })).min(1, "At least one line item is required"),
});

export default function ReceiptsPage() {
  const [, setLocation] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  const { data: receipts, isLoading } = useGetReceipts();
  const { data: warehouses } = useGetWarehouses();
  const { data: suppliers } = useGetSuppliers();
  const { data: products } = useGetProducts();
  
  const createMutation = useCreateReceipt();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { supplierId: null, warehouseId: 0, referenceDocument: "", lines: [{ productId: 0, quantity: 1 }] },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });

  const onSubmit = (data: z.infer<typeof schema>) => {
    createMutation.mutate({ data: { ...data, supplierId: data.supplierId || null, referenceDocument: data.referenceDocument || null } as any }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetReceiptsQueryKey() });
        setDialogOpen(false);
        toast({ title: "Receipt drafted successfully" });
        setLocation(`/operations/receipts/${res.id}`);
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err?.data?.error || "Failed to create receipt" });
      }
    });
  };

  const filtered = useMemo(() => {
    if (!receipts) return [];
    return receipts.filter(r => {
      const q = search.toLowerCase();
      const matchSearch = !q || (r.referenceDocument ?? "").toLowerCase().includes(q) ||
        (r.warehouseName ?? "").toLowerCase().includes(q) || (r.supplierName ?? "").toLowerCase().includes(q) ||
        String(r.id).includes(q);
      const matchStatus = !statusFilter || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [receipts, search, statusFilter]);

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader 
        title="Stock Receipts" 
        description="Manage incoming stock from suppliers into your warehouses."
        action={
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if(open) form.reset(); }}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/20 hover-elevate">
                <Plus className="w-4 h-4 mr-2" /> New Receipt
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl glass-panel border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Draft New Receipt</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="warehouseId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Destination Warehouse</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                          <FormControl><SelectTrigger className="border-border"><SelectValue placeholder="Select warehouse..." /></SelectTrigger></FormControl>
                          <SelectContent>{warehouses?.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="supplierId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Supplier (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                          <FormControl><SelectTrigger className="border-border"><SelectValue placeholder="Select supplier..." /></SelectTrigger></FormControl>
                          <SelectContent>{suppliers?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="referenceDocument" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reference (PO / Invoice #)</FormLabel>
                      <FormControl><Input placeholder="PO-2024-001" className="border-border" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="bg-secondary p-4 rounded-xl border border-border/50 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-semibold text-sm">Product Lines</h4>
                      <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: 0, quantity: 1 })} className="h-8 border-border">
                        <Plus className="w-3 h-3 mr-1" /> Add Line
                      </Button>
                    </div>
                    {fields.map((f, index) => (
                      <div key={f.id} className="flex gap-4 items-start">
                        <FormField control={form.control} name={`lines.${index}.productId`} render={({ field }) => (
                          <FormItem className="flex-1">
                            <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                              <FormControl><SelectTrigger className="border-border"><SelectValue placeholder="Select product..." /></SelectTrigger></FormControl>
                              <SelectContent>{products?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name} ({p.sku})</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={form.control} name={`lines.${index}.quantity`} render={({ field }) => (
                          <FormItem className="w-24">
                            <FormControl><Input type="number" step="0.01" min="0" className="border-border" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)} className="shrink-0 h-10 w-10 opacity-80 hover:opacity-100 transition-opacity">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {form.formState.errors.lines && <p className="text-sm text-red-500 font-medium">{form.formState.errors.lines.message}</p>}
                  </div>
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? "Creating..." : "Save Draft"}</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Toolbar row */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{filtered.length} receipt{filtered.length !== 1 ? "s" : ""}</p>
        <ViewToolbar
          search={search} onSearchChange={setSearch}
          statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
          viewMode={viewMode} onViewModeChange={setViewMode}
          showKanban statuses={["draft","waiting","ready","done","canceled"]}
          placeholder="Search receipts…"
        />
      </div>

      {viewMode === "kanban" ? (
        <KanbanBoard
          items={filtered}
          columns={KANBAN_STATUS_COLUMNS}
          statusKey="status"
          emptyMessage="No receipts"
          renderCard={r => (
            <Link href={`/operations/receipts/${r.id}`}>
              <div className="bg-card border border-border/50 rounded-xl p-3 hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer group">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs text-muted-foreground">#{r.id}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="font-semibold text-sm mb-2">{r.referenceDocument || "No reference"}</p>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Warehouse className="w-3 h-3" />{r.warehouseName || "—"}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="w-3 h-3" />{format(new Date(r.createdAt), 'MMM d, yyyy')}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-border/30 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{r.supplierName || "No supplier"}</span>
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
                <TableHead>Reference</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground">No receipts found.</TableCell></TableRow>
              ) : (
                filtered.map(r => (
                  <TableRow key={r.id} className="hover:bg-black/[0.04] border-border/50">
                    <TableCell className="font-mono text-muted-foreground">#{r.id}</TableCell>
                    <TableCell>{format(new Date(r.createdAt), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-medium">{r.referenceDocument || "-"}</TableCell>
                    <TableCell className="text-muted-foreground">{r.warehouseName}</TableCell>
                    <TableCell className="text-muted-foreground">{r.supplierName || "-"}</TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                    <TableCell className="text-right">
                      <Link href={`/operations/receipts/${r.id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium h-9 px-3 hover:bg-primary/20 text-primary transition-colors">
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
