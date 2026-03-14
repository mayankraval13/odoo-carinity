import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetDeliveries, useCreateDelivery, useGetWarehouses, useGetCustomers, useGetProducts, getGetDeliveriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { StatusBadge } from "@/components/ui/badge-custom";
import { useToast } from "@/hooks/use-toast";
import { Plus, ArrowRight, Trash2, Eye, CalendarDays, Warehouse, Truck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { DeliveryFlowModal } from "@/components/DeliveryFlowModal";
import { cn } from "@/lib/utils";
import { ViewToolbar } from "@/components/ViewToolbar";
import { KanbanBoard, KANBAN_STATUS_COLUMNS } from "@/components/KanbanBoard";

const schema = z.object({
  deliveryType: z.enum(["customer", "warehouse"]),
  warehouseId: z.coerce.number().min(1, "Source warehouse is required"),
  customerId: z.coerce.number().optional().nullable(),
  toWarehouseId: z.coerce.number().optional().nullable(),
  referenceDocument: z.string().optional(),
  scheduledDate: z.date().optional().nullable(),
  lines: z.array(z.object({
    productId: z.coerce.number().min(1, "Product is required"),
    quantity: z.coerce.number().min(0.01, "Quantity must be > 0"),
  })).min(1, "At least one line item is required"),
});

type FormValues = z.infer<typeof schema>;

type DeliveryRow = {
  id: number;
  status: "draft" | "waiting" | "ready" | "done" | "canceled";
  referenceDocument?: string | null;
  warehouseName?: string | null;
  customerName?: string | null;
  toWarehouseName?: string | null;
  scheduledDate?: string | null;
  createdAt: string;
};

export default function DeliveriesPage() {
  const [, setLocation] = useLocation();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [flowDelivery, setFlowDelivery] = useState<DeliveryRow | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");

  const { data: deliveries, isLoading } = useGetDeliveries();
  const { data: warehouses } = useGetWarehouses();
  const { data: customers } = useGetCustomers();
  const { data: products } = useGetProducts();

  const createMutation = useCreateDelivery();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      deliveryType: "customer",
      warehouseId: 0,
      customerId: null,
      toWarehouseId: null,
      referenceDocument: "",
      scheduledDate: null,
      lines: [{ productId: 0, quantity: 1 }],
    },
  });

  const deliveryType = form.watch("deliveryType");
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });

  const onSubmit = (data: FormValues) => {
    const payload: any = {
      warehouseId: data.warehouseId,
      referenceDocument: data.referenceDocument || null,
      scheduledDate: data.scheduledDate ? format(data.scheduledDate, "MMM d, yyyy") : null,
      lines: data.lines,
    };
    if (data.deliveryType === "customer") {
      payload.customerId = data.customerId || null;
      payload.toWarehouseId = null;
    } else {
      payload.customerId = null;
      payload.toWarehouseId = data.toWarehouseId || null;
    }

    createMutation.mutate({ data: payload }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetDeliveriesQueryKey() });
        setDialogOpen(false);
        toast({ title: "Delivery order drafted" });
        setLocation(`/operations/deliveries/${res.id}`);
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err?.data?.error || "Failed to create delivery" });
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (open) form.reset();
  };

  const filtered = useMemo(() => {
    if (!deliveries) return [];
    return deliveries.filter(d => {
      const row = d as unknown as DeliveryRow;
      const q = search.toLowerCase();
      const matchSearch = !q || (d.referenceDocument ?? "").toLowerCase().includes(q) ||
        (row.warehouseName ?? "").toLowerCase().includes(q) || (row.customerName ?? "").toLowerCase().includes(q) ||
        (row.toWarehouseName ?? "").toLowerCase().includes(q) || String(d.id).includes(q);
      const matchStatus = !statusFilter || d.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [deliveries, search, statusFilter]);

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader
        title="Delivery Orders"
        description="Manage outgoing stock to customers or other warehouses."
        action={
          <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/20 hover-elevate">
                <Plus className="w-4 h-4 mr-2" /> New Delivery
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl glass-panel border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Draft New Delivery Order</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 pt-4">

                  {/* Delivery Type Toggle */}
                  <FormField
                    control={form.control}
                    name="deliveryType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Delivery Type</FormLabel>
                        <div className="flex gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => field.onChange("customer")}
                            className={cn(
                              "flex-1 flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all",
                              field.value === "customer"
                                ? "bg-primary/20 border-primary text-primary"
                                : "border-border bg-black/[0.04] text-muted-foreground hover:bg-black/[0.06]"
                            )}
                          >
                            <Truck className="w-4 h-4" />
                            Warehouse → Customer
                          </button>
                          <button
                            type="button"
                            onClick={() => field.onChange("warehouse")}
                            className={cn(
                              "flex-1 flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all",
                              field.value === "warehouse"
                                ? "bg-primary/20 border-primary text-primary"
                                : "border-border bg-black/[0.04] text-muted-foreground hover:bg-black/[0.06]"
                            )}
                          >
                            <Warehouse className="w-4 h-4" />
                            Warehouse → Warehouse
                          </button>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Source & Destination */}
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="warehouseId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Source Warehouse</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                            <FormControl>
                              <SelectTrigger className="border-border">
                                <SelectValue placeholder="Select warehouse..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {warehouses?.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {deliveryType === "customer" ? (
                      <FormField
                        control={form.control}
                        name="customerId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Destination Customer</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                              <FormControl>
                                <SelectTrigger className="border-border">
                                  <SelectValue placeholder="Select customer..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {customers?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name="toWarehouseId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Destination Warehouse</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                              <FormControl>
                                <SelectTrigger className="border-border">
                                  <SelectValue placeholder="Select warehouse..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {warehouses?.map(w => <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>

                  {/* Reference & Scheduled Date */}
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="referenceDocument"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reference (SO / Order #)</FormLabel>
                          <FormControl>
                            <Input placeholder="SO-2024-001" className="border-border" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="scheduledDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scheduled Date</FormLabel>
                          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant="outline"
                                  type="button"
                                  className={cn(
                                    "w-full justify-start text-left font-normal bg-background border-border hover:bg-background/70",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  <CalendarDays className="w-4 h-4 mr-2 shrink-0 opacity-70" />
                                  {field.value ? format(field.value, "MMM d, yyyy") : "Pick a date"}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value ?? undefined}
                                onSelect={(date) => { field.onChange(date); setCalendarOpen(false); }}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Product Lines */}
                  <div className="bg-secondary p-4 rounded-xl border border-border/50 space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold text-sm">Product Lines</h4>
                      <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: 0, quantity: 1 })} className="h-8 border-border">
                        <Plus className="w-3 h-3 mr-1" /> Add Line
                      </Button>
                    </div>
                    {fields.map((f, index) => (
                      <div key={f.id} className="flex gap-4 items-start">
                        <FormField
                          control={form.control}
                          name={`lines.${index}.productId`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <Select onValueChange={field.onChange} value={field.value ? field.value.toString() : ""}>
                                <FormControl>
                                  <SelectTrigger className="border-border">
                                    <SelectValue placeholder="Select product..." />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {products?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name} ({p.sku})</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`lines.${index}.quantity`}
                          render={({ field }) => (
                            <FormItem className="w-24">
                              <FormControl>
                                <Input type="number" step="0.01" min="0" className="border-border" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)} className="shrink-0 h-10 w-10 opacity-80 hover:opacity-100">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {form.formState.errors.lines && (
                      <p className="text-sm text-red-500 font-medium">{form.formState.errors.lines.message}</p>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={createMutation.isPending}>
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
        <p className="text-sm text-muted-foreground">{filtered.length} deliver{filtered.length !== 1 ? "ies" : "y"}</p>
        <ViewToolbar
          search={search} onSearchChange={setSearch}
          statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
          viewMode={viewMode} onViewModeChange={setViewMode}
          showKanban statuses={["draft","waiting","ready","done","canceled"]}
          placeholder="Search deliveries…"
        />
      </div>

      {viewMode === "kanban" ? (
        <KanbanBoard
          items={filtered}
          columns={KANBAN_STATUS_COLUMNS}
          statusKey="status"
          emptyMessage="No deliveries"
          renderCard={d => {
            const row = d as unknown as DeliveryRow;
            const toDisplay = row.customerName || row.toWarehouseName;
            const isW2W = !row.customerName && !!row.toWarehouseName;
            return (
              <Link href={`/operations/deliveries/${d.id}`}>
                <div className="bg-card border border-border/50 rounded-xl p-3 hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs text-muted-foreground">#{d.id}</span>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="font-semibold text-sm mb-2">{d.referenceDocument || "No reference"}</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Warehouse className="w-3 h-3" />{row.warehouseName || "—"}
                      <ArrowRight className="w-3 h-3 mx-0.5" />
                      {isW2W ? <Warehouse className="w-3 h-3" /> : <Truck className="w-3 h-3" />}
                      {toDisplay || "—"}
                    </div>
                    {row.scheduledDate && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="w-3 h-3" />{row.scheduledDate}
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
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>
                    <span className="flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" /> Schedule Date
                    </span>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">No deliveries found.</TableCell>
                  </TableRow>
                ) : (
                  filtered.map((d) => {
                    const row = d as unknown as DeliveryRow;
                    const toDisplay = row.customerName || row.toWarehouseName;
                    const isW2W = !row.customerName && !!row.toWarehouseName;
                    return (
                      <TableRow key={d.id} className="hover:bg-black/[0.04] border-border/50">
                        <TableCell className="font-mono text-muted-foreground text-xs">#{d.id}</TableCell>
                        <TableCell className="text-sm">{format(new Date(d.createdAt), "MMM d, yyyy")}</TableCell>
                        <TableCell className="font-medium">{d.referenceDocument || <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">{row.warehouseName || <span className="text-muted-foreground/50">—</span>}</TableCell>
                        <TableCell className="text-sm">
                          {toDisplay ? (
                            <span className="flex items-center gap-1.5">
                              {isW2W ? <Warehouse className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> : <Truck className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                              <span className="text-muted-foreground">{toDisplay}</span>
                            </span>
                          ) : <span className="text-muted-foreground/50">—</span>}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{row.customerName || <span className="text-muted-foreground/50">—</span>}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {row.scheduledDate ? <span className="text-foreground">{row.scheduledDate}</span> : <span className="text-muted-foreground/50">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={d.status} />
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors" title="View progress flow" onClick={() => setFlowDelivery(row)}>
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Link href={`/operations/deliveries/${d.id}`} className="inline-flex items-center justify-center rounded-md text-sm font-medium h-9 px-3 hover:bg-primary/20 text-primary transition-colors">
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

      {flowDelivery && (
        <DeliveryFlowModal
          open={!!flowDelivery}
          onClose={() => setFlowDelivery(null)}
          delivery={flowDelivery}
        />
      )}
    </div>
  );
}
