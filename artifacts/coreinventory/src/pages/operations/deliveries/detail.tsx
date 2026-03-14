import { useRoute, Link } from "wouter";
import { useGetDelivery, useValidateDelivery, useUpdateDeliveryStatus, getGetDeliveryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, CheckCircle, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge-custom";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function DeliveryDetail() {
  const [, params] = useRoute("/operations/deliveries/:id");
  const id = parseInt(params?.id || "0");
  const { data: delivery, isLoading } = useGetDelivery(id, { query: { enabled: !!id } });
  
  const validateMutation = useValidateDelivery();
  const statusMutation = useUpdateDeliveryStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleValidate = () => {
    validateMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Delivery validated", description: "Stock deducted successfully." });
        queryClient.invalidateQueries({ queryKey: getGetDeliveryQueryKey(id) });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Validation failed", description: err?.data?.error || "Insufficient stock or error." });
      }
    });
  };

  const markReady = () => {
    statusMutation.mutate({ id, data: { status: "ready" } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDeliveryQueryKey(id) })
    });
  };

  if (isLoading) return <FullPageLoader />;
  if (!delivery) return <div className="p-8 text-center text-red-500">Delivery not found.</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href="/operations/deliveries" className="text-sm text-muted-foreground hover:text-primary flex items-center transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Deliveries
        </Link>
      </div>

      <PageHeader 
        title={`Delivery Order #${delivery.id}`} 
        description={`Created on ${format(new Date(delivery.createdAt), 'MMMM d, yyyy')}`}
        action={
          <div className="flex gap-3">
            {delivery.status === "draft" && (
              <Button variant="outline" onClick={markReady} disabled={statusMutation.isPending}>
                Mark as Ready
              </Button>
            )}
            {delivery.status !== "done" && delivery.status !== "canceled" && (
              <Button 
                onClick={handleValidate} 
                disabled={validateMutation.isPending}
                className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20 shadow-lg"
              >
                <CheckCircle className="w-4 h-4 mr-2" /> 
                {validateMutation.isPending ? "Validating..." : "Validate"}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-border/50 bg-card">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Status</p>
            <div className="mt-2"><StatusBadge status={delivery.status} /></div>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-card">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Source Warehouse</p>
            <p className="text-lg font-semibold text-foreground">{delivery.warehouseName}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-card">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Customer</p>
            <p className="text-lg font-semibold text-foreground">{delivery.customerName || "N/A"}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-secondary/20">
          <CardTitle className="text-lg flex items-center gap-2">
            <PackageOpen className="w-5 h-5 text-primary" /> Delivery Lines
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Quantity Required</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {delivery.lines.map((line, i) => (
                <TableRow key={i} className="hover:bg-black/[0.04] border-border/50">
                  <TableCell className="font-medium">{line.productName}</TableCell>
                  <TableCell className="text-muted-foreground font-mono">{line.productSku}</TableCell>
                  <TableCell className="text-right font-bold text-orange-400">-{line.quantity}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
