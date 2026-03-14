import { useState } from "react";
import { Link } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetWarehouses, useCreateWarehouse, getGetWarehousesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Plus, ArrowRight, Trash2, Warehouse, Layers, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const RACK_SUGGESTIONS = ["Rack A", "Rack B", "Rack C", "Store", "Reception", "Dispatch", "Cold Storage", "Quality Check", "Returns"];

const schema = z.object({
  name: z.string().min(2, "Warehouse name is required"),
  address: z.string().optional(),
  locations: z.array(z.object({
    name: z.string().min(1, "Rack name is required"),
    description: z.string().optional(),
  })).optional(),
});

type FormValues = z.infer<typeof schema>;
type WarehouseRow = { id: number; name: string; address?: string | null; locations?: { id: number; name: string }[] };

export default function WarehousesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: warehouses, isLoading } = useGetWarehouses();
  const createMutation = useCreateWarehouse();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", address: "", locations: [] },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "locations" });

  const addSuggestion = (name: string) => {
    const already = fields.some(f => f.name === name);
    if (!already) append({ name, description: "" });
  };

  const onSubmit = (data: FormValues) => {
    const payload: any = {
      name: data.name,
      address: data.address || null,
      locations: (data.locations ?? []).filter(l => l.name.trim()),
    };
    createMutation.mutate({ data: payload }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWarehousesQueryKey() });
        setDialogOpen(false);
        form.reset();
        toast({ title: "Warehouse created" });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err?.data?.error || "Failed to create" });
      },
    });
  };

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (open) form.reset({ name: "", address: "", locations: [] });
  };

  if (isLoading) return <FullPageLoader />;

  return (
    <div>
      <PageHeader
        title="Warehouses"
        description="Manage storage facilities and their internal racks and zones."
        action={
          <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/20 hover-elevate">
                <Plus className="w-4 h-4 mr-2" /> New Warehouse
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl glass-panel border-border max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Warehouse className="w-4 h-4 text-primary" />
                  Register New Warehouse
                </DialogTitle>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 pt-2">

                  {/* Basic info */}
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Warehouse Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Main DC, North Hub..." className="border-border" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                          <FormControl>
                            <Input placeholder="123 Storage Lane" className="border-border" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Racks / Locations section */}
                  <div className="rounded-xl border border-border bg-secondary p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-primary" />
                          <h4 className="font-semibold text-sm">Racks & Locations</h4>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Add the internal zones of this warehouse — racks, stores, reception areas, etc.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => append({ name: "", description: "" })}
                        className="h-8 border-border shrink-0"
                      >
                        <Plus className="w-3 h-3 mr-1" /> Add Rack
                      </Button>
                    </div>

                    {/* Quick suggestion chips */}
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Quick add:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {RACK_SUGGESTIONS.map(s => {
                          const used = fields.some(f => f.name === s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => addSuggestion(s)}
                              disabled={used}
                              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                                used
                                  ? "border-border/50 bg-black/[0.04] text-muted-foreground/40 cursor-default"
                                  : "border-white/15 bg-black/[0.04] text-muted-foreground hover:bg-primary/20 hover:border-primary/50 hover:text-primary cursor-pointer"
                              }`}
                            >
                              {used ? "✓ " : "+ "}{s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rack rows */}
                    {fields.length > 0 && (
                      <div className="space-y-2">
                        {fields.map((f, index) => (
                          <div key={f.id} className="flex gap-2 items-start">
                            <FormField
                              control={form.control}
                              name={`locations.${index}.name`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormControl>
                                    <Input
                                      placeholder={`e.g. ${RACK_SUGGESTIONS[index % RACK_SUGGESTIONS.length]}`}
                                      className="bg-background border-border h-9"
                                      {...field}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`locations.${index}.description`}
                              render={({ field }) => (
                                <FormItem className="flex-1">
                                  <FormControl>
                                    <Input
                                      placeholder="Description (optional)"
                                      className="bg-background border-border h-9"
                                      {...field}
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => remove(index)}
                              className="h-9 w-9 text-red-500/70 hover:text-red-500 hover:bg-red-500/10 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {fields.length === 0 && (
                      <div className="text-center py-4 text-xs text-muted-foreground/50 border border-dashed border-border rounded-lg">
                        No racks added yet. Use "Add Rack" or the quick-add chips above.
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? "Creating..." : "Create Warehouse"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="border-border/50 bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-secondary/30">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Warehouse Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Racks & Zones</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!warehouses?.length ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">No warehouses defined.</TableCell>
                </TableRow>
              ) : (
                warehouses.map((wh) => {
                  const row = wh as unknown as WarehouseRow;
                  return (
                    <TableRow key={wh.id} className="hover:bg-black/[0.04] border-border/50 align-top">
                      <TableCell className="font-medium text-foreground py-3">
                        <div className="flex items-center gap-2">
                          <Warehouse className="w-4 h-4 text-muted-foreground shrink-0" />
                          {wh.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground py-3 text-sm">{wh.address || <span className="text-muted-foreground/40">—</span>}</TableCell>
                      <TableCell className="py-3">
                        {row.locations && row.locations.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {row.locations.map(loc => (
                              <Badge
                                key={loc.id}
                                variant="secondary"
                                className="text-xs bg-primary/10 border border-primary/20 text-primary/80 font-normal"
                              >
                                <Layers className="w-2.5 h-2.5 mr-1 opacity-70" />
                                {loc.name}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground/40 italic">No racks defined</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right py-3">
                        <Link
                          href={`/warehouses/${wh.id}`}
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium h-9 px-3 hover:bg-primary/20 text-primary transition-colors"
                        >
                          Manage <ArrowRight className="w-4 h-4 ml-2" />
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
    </div>
  );
}
