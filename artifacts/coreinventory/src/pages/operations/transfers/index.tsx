import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetTransfers, useCreateTransfer, useGetWarehouses, useGetLocations, useGetProducts,
  getGetTransfersQueryKey,
} from "@workspace/api-client-react";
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
import { Plus, ArrowRight, Trash2, ArrowRightLeft, Warehouse, MoveRight, CalendarDays } from "lucide-react";
import { ViewToolbar } from "@/components/ViewToolbar";
import { KanbanBoard, KANBAN_STATUS_COLUMNS } from "@/components/KanbanBoard";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";

const schema = z.object({
  warehouseId: z.coerce.number().min(1, "Warehouse is required"),
  referenceDocument: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(z.object({
    productId: z.coerce.number().min(1, "Product is required"),
    fromLocationId: z.coerce.number().min(1, "From location is required"),
    toLocationId: z.coerce.number().min(1, "To location is required"),
    quantity: z.coerce.number().min(0.01, "Quantity must be > 0"),
  })).min(1, "At least one line is required"),
});

type FormValues = z.infer<typeof schema>;

export default function TransfersPage() {
  const [, setLocation] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  const { data: transfers, isLoading } = useGetTransfers();
  const { data: warehouses } = useGetWarehouses();
  const { data: products } = useGetProducts();

  const createMutation = useCreateTransfer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      warehouseId: 0,
      referenceDocument: "",
      notes: "",
      lines: [{ productId: 0, fromLocationId: 0, toLocationId: 0, quantity: 1 }],
    },
  });

  const selectedWarehouseId = form.watch("warehouseId");
  const { data: locations } = useGetLocations(
    { warehouseId: selectedWarehouseId || undefined },
    { query: { enabled: !!selectedWarehouseId } }
  );

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });

  const onSubmit = (data: FormValues) => {
    const payload: any = {
      warehouseId: data.warehouseId,
      referenceDocument: data.referenceDocument || null,
      notes: data.notes || null,
      lines: data.lines.map(l => ({
        productId: l.productId,
        fromLocationId: l.fromLocationId,
        toLocationId: l.toLocationId,
        quantity: l.quantity,
      })),
    };

    createMutation.mutate({ data: payload }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetTransfersQueryKey() });
        setDialogOpen(false);
        toast({ title: "Transfer created" });
        setLocation(`/operations/transfers/${res.id}`);
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err?.data?.error || "Failed to create transfer" });
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (open) form.reset();
  };

  const filtered = useMemo(() => {
    if (!transfers) return [];
    return transfers.filter(t => {
      const row = t as any;
      const q = search.toLowerCase();
      const matchSearch = !q || (t.referenceDocument ?? "").toLowerCase().includes(q) ||
        (row.warehouseName ?? "").toLowerCase().includes(q) || String(t.id).includes(q) ||
        (row.notes ?? "").toLowerCase().includes(q);
      const matchStatus = !statusFilter || t.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [transfers, search, statusFilter]);

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader
        title="Internal Transfers"
        description="Move stock between racks, zones, and locations within a warehouse."
        action={
          <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/20 hover-elevate">
                <Plus className="w-4 h-4 mr-2" /> New Transfer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl glass-panel border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-primary" />
                  New Internal Transfer
                </DialogTitle>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 pt-2">

                  {/* Warehouse selector — step 1 */}
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Warehouse className="w-4 h-4 text-primary" />
                      <span className="text-sm font-semibold text-primary">Step 1 — Select Warehouse</span>
                    </div>
                    <FormField
                      control={form.control}
                      name="warehouseId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-muted-foreground">
                            All rack and location options below will be scoped to this warehouse.
                          </FormLabel>
                          <Select
                            onValueChange={(v) => {
                              field.onChange(v);
                              form.setValue("lines", [{ productId: 0, fromLocationId: 0, toLocationId: 0, quantity: 1 }]);
                            }}
                            value={field.value ? field.value.toString() : ""}
                          >
                            <FormControl>
                              <SelectTrigger className="bg-background border-border mt-1">
                                <SelectValue placeholder="Choose a warehouse..." />
                              </SelectTrigger>
                            </FormControl>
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Reference & Notes */}
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="referenceDocument"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference</FormLabel>
                          <FormControl>
                            <Input placeholder="TRF-2024-001" className="border-border" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Input placeholder="Reason for transfer..." className="border-border" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Product Lines */}
                  <div className={`rounded-xl border space-y-4 p-4 transition-all ${selectedWarehouseId ? "bg-secondary border-border/50" : "bg-secondary/50 border-border/50 opacity-50 pointer-events-none"}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-sm">Step 2 — Transfer Lines</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {selectedWarehouseId
                            ? `${locations?.length ?? 0} location(s) available in selected warehouse`
                            : "Select a warehouse first to see available locations"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => append({ productId: 0, fromLocationId: 0, toLocationId: 0, quantity: 1 })}
                        className="h-8 border-border"
                        disabled={!selectedWarehouseId}
                      >
                        <Plus className="w-3 h-3 mr-1" /> Add Line
                      </Button>
                    </div>

                    {fields.map((f, index) => (
                      <div key={f.id} className="bg-secondary rounded-lg p-3 border border-border/50 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-muted-foreground">Line {index + 1}</span>
                          {fields.length > 1 && (
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="h-6 w-6 text-red-500 hover:text-red-300 hover:bg-red-500/10">
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>

                        {/* Product */}
                        <FormField
                          control={form.control}
                          name={`lines.${index}.productId`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-xs text-muted-foreground">Product</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                                <FormControl>
                                  <SelectTrigger className="bg-background border-border h-9">
                                    <SelectValue placeholder="Select product..." />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {products?.map(p => (
                                    <SelectItem key={p.id} value={p.id.toString()}>
                                      {p.name} <span className="text-muted-foreground ml-1">({p.sku})</span>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* From → To locations */}
                        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end">
                          <FormField
                            control={form.control}
                            name={`lines.${index}.fromLocationId`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs text-muted-foreground">From Location / Rack</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                                  <FormControl>
                                    <SelectTrigger className="bg-background border-border h-9">
                                      <SelectValue placeholder="Source rack..." />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {locations?.map(l => (
                                      <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                                    ))}
                                    {!locations?.length && (
                                      <div className="px-3 py-2 text-xs text-muted-foreground">No locations found</div>
                                    )}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="flex items-center justify-center pb-0.5">
                            <MoveRight className="w-4 h-4 text-primary/60" />
                          </div>

                          <FormField
                            control={form.control}
                            name={`lines.${index}.toLocationId`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs text-muted-foreground">To Location / Rack</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                                  <FormControl>
                                    <SelectTrigger className="bg-background border-border h-9">
                                      <SelectValue placeholder="Destination rack..." />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {locations?.map(l => (
                                      <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                                    ))}
                                    {!locations?.length && (
                                      <div className="px-3 py-2 text-xs text-muted-foreground">No locations found</div>
                                    )}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Quantity */}
                        <FormField
                          control={form.control}
                          name={`lines.${index}.quantity`}
                          render={({ field }) => (
                            <FormItem className="w-32">
                              <FormLabel className="text-xs text-muted-foreground">Quantity</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" min="0.01" className="bg-background border-border h-9" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    ))}

                    {form.formState.errors.lines && (
                      <p className="text-sm text-red-500 font-medium">{form.formState.errors.lines.message}</p>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={createMutation.isPending || !selectedWarehouseId}>
                      {createMutation.isPending ? "Creating..." : "Save Draft"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Toolbar row */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{filtered.length} transfer{filtered.length !== 1 ? "s" : ""}</p>
        <ViewToolbar
          search={search} onSearchChange={setSearch}
          statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
          viewMode={viewMode} onViewModeChange={setViewMode}
          showKanban statuses={["draft","waiting","ready","done","canceled"]}
          placeholder="Search transfers…"
        />
      </div>

      {viewMode === "kanban" ? (
        <KanbanBoard
          items={filtered}
          columns={KANBAN_STATUS_COLUMNS}
          statusKey="status"
          emptyMessage="No transfers"
          renderCard={t => {
            const row = t as any;
            return (
              <Link href={`/operations/transfers/${t.id}`}>
                <div className="bg-card border border-border/50 rounded-xl p-3 hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs text-muted-foreground">#{t.id}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="font-semibold text-sm mb-2">{t.referenceDocument || "No reference"}</p>
                  <div className="space-y-1">
                    {row.warehouseName && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Warehouse className="w-3 h-3" />{row.warehouseName}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="w-3 h-3" />{format(new Date(t.createdAt), 'MMM d, yyyy')}
                    </div>
                    {t.lines?.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {t.lines.length} line{t.lines.length !== 1 ? "s" : ""}
                      </div>
                    )}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border/30 flex justify-end">
                    <ArrowRight className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </Link>
            );
          }}
        />
      ) : (
        <Card className="border-border/50 bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary/30">
                <TableRow className="hover:bg-transparent border-border/50">
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Lines</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">No transfers found.</TableCell>
                  </TableRow>
                ) : (
                  filtered.map((t) => {
                    const row = t as any;
                    return (
                      <TableRow key={t.id} className="hover:bg-black/[0.04] border-border/50">
                        <TableCell className="font-mono text-muted-foreground text-xs">#{t.id}</TableCell>
                        <TableCell className="text-sm">{format(new Date(t.createdAt), "MMM d, yyyy")}</TableCell>
                        <TableCell className="font-medium">{t.referenceDocument || <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>
                          {row.warehouseName ? (
                            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Warehouse className="w-3.5 h-3.5 shrink-0" />{row.warehouseName}
                            </span>
                          ) : <span className="text-muted-foreground/50 text-sm">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            {t.lines.slice(0, 2).map((l: any, i: number) => (
                              <span key={i} className="text-xs text-muted-foreground flex items-center gap-1">
                                <span className="text-foreground/80">{l.productName}</span>
                                {l.fromLocationName && l.toLocationName && (
                                  <>
                                    <span className="text-muted-foreground/40 mx-0.5">·</span>
                                    <span className="font-mono text-xs opacity-60">{l.fromLocationName}</span>
                                    <MoveRight className="w-3 h-3 opacity-40" />
                                    <span className="font-mono text-xs opacity-60">{l.toLocationName}</span>
                                  </>
                                )}
                              </span>
                            ))}
                            {t.lines.length > 2 && <span className="text-xs text-muted-foreground/50">+{t.lines.length - 2} more</span>}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[160px] truncate">{row.notes || <span className="text-muted-foreground/40">—</span>}</TableCell>
                        <TableCell><StatusBadge status={t.status} /></TableCell>
                        <TableCell className="text-right">
                          <Link href={`/operations/transfers/${t.id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium h-9 px-3 hover:bg-primary/20 text-primary transition-colors">
                            Open <ArrowRight className="w-4 h-4 ml-2" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
