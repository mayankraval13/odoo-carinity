import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetWarehouse, useCreateLocation, getGetWarehouseQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Map } from "lucide-react";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export default function WarehouseDetail() {
  const [, params] = useRoute("/warehouses/:id");
  const id = parseInt(params?.id || "0");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: warehouse, isLoading } = useGetWarehouse(id, { query: { enabled: !!id } });
  const createMutation = useCreateLocation();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    createMutation.mutate({ data: { warehouseId: id, name: data.name, description: data.description || null } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWarehouseQueryKey(id) });
        setDialogOpen(false);
        form.reset();
        toast({ title: "Location added" });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err?.data?.error || "Failed to create location" });
      }
    });
  };

  if (isLoading) return <FullPageLoader />;
  if (!warehouse) return <div className="p-8 text-center text-red-500">Warehouse not found.</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href="/warehouses" className="text-sm text-muted-foreground hover:text-primary flex items-center transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Warehouses
        </Link>
      </div>

      <PageHeader 
        title={warehouse.name} 
        description={warehouse.address || "No address provided"}
        action={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="shadow-lg shadow-primary/20 hover-elevate">
                <Plus className="w-4 h-4 mr-2" /> Add Location
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-panel border-border">
              <DialogHeader>
                <DialogTitle>Add Location to {warehouse.name}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location Name</FormLabel>
                        <FormControl><Input placeholder="Bin A1, Aisle 4..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl><Input placeholder="Cold storage section" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end pt-4">
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? "Adding..." : "Add Location"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        }
      />

      <Card className="border-border/50 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-secondary/20">
          <CardTitle className="text-lg flex items-center gap-2">
            <Map className="w-5 h-5 text-primary" /> Internal Locations
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Location Name</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {warehouse.locations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={2} className="h-32 text-center text-muted-foreground">No locations defined in this warehouse.</TableCell>
                </TableRow>
              ) : (
                warehouse.locations.map((loc) => (
                  <TableRow key={loc.id} className="hover:bg-black/[0.04] border-border/50">
                    <TableCell className="font-medium">{loc.name}</TableCell>
                    <TableCell className="text-muted-foreground">{loc.description || "-"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
