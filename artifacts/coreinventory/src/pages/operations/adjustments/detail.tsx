import { useRoute, Link } from "wouter";
import { useGetAdjustments, useValidateAdjustment } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, CheckCircle, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge-custom";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function AdjustmentDetail() {
  const [, params] = useRoute("/operations/adjustments/:id");
  const id = parseInt(params?.id || "0");
  // Simple workaround to get single adjustment since the API might only expose the list hook (based on schema)
  const { data: adjustments, isLoading } = useGetAdjustments();
  const adjustment = adjustments?.find(a => a.id === id);
  
  const validateMutation = useValidateAdjustment();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleValidate = () => {
    validateMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Adjustment validated", description: "Inventory corrected successfully." });
        queryClient.invalidateQueries({ queryKey: ["/api/adjustments"] });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Validation failed", description: err?.data?.error || "Error applying adjustment." });
      }
    });
  };

  if (isLoading) return <FullPageLoader />;
  if (!adjustment) return <div className="p-8 text-center text-red-500">Adjustment not found.</div>;

  return (
    <div>
      <div className="mb-6">
        <Link href="/operations/adjustments" className="text-sm text-muted-foreground hover:text-primary flex items-center transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Adjustments
        </Link>
      </div>

      <PageHeader 
        title={`Adjustment #${adjustment.id}`} 
        description={`Created on ${format(new Date(adjustment.createdAt), 'MMMM d, yyyy')}`}
        action={
          <div className="flex gap-3">
            {adjustment.status !== "done" && adjustment.status !== "canceled" && (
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

      <div className="grid grid-cols-1 gap-6 mb-8">
        <Card className="border-border/50 bg-card">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Notes</p>
                <p className="text-lg font-medium text-foreground">{adjustment.notes || "No notes provided"}</p>
              </div>
              <StatusBadge status={adjustment.status} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-secondary/20">
          <CardTitle className="text-lg flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-primary" /> Adjusted Lines
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Product</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Quantity Delta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {adjustment.lines.map((line, i) => (
                <TableRow key={i} className="hover:bg-black/[0.04] border-border/50">
                  <TableCell className="font-medium">{line.productName} <span className="text-muted-foreground ml-2 text-xs">({line.productSku})</span></TableCell>
                  <TableCell className="text-muted-foreground">{line.locationName || "Unknown"}</TableCell>
                  <TableCell className={`text-right font-bold ${line.quantity > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {line.quantity > 0 ? '+' : ''}{line.quantity}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
