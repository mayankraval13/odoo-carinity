import { useRoute, Link } from "wouter";
import { useGetTransfer, useValidateTransfer, getGetTransferQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, CheckCircle, ArrowRightLeft, Warehouse, FileText, MoveRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge-custom";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function TransferDetail() {
  const [, params] = useRoute("/operations/transfers/:id");
  const id = parseInt(params?.id || "0");
  const { data: transfer, isLoading } = useGetTransfer(id, { query: { enabled: !!id } });

  const validateMutation = useValidateTransfer();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleValidate = () => {
    validateMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Transfer validated", description: "Stock moved successfully between locations." });
        queryClient.invalidateQueries({ queryKey: getGetTransferQueryKey(id) });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Validation failed", description: err?.data?.error || "Error during transfer." });
      },
    });
  };

  if (isLoading) return <FullPageLoader />;
  if (!transfer) return <div className="p-8 text-center text-red-500">Transfer not found.</div>;

  const row = transfer as any;

  return (
    <div>
      <div className="mb-6">
        <Link href="/operations/transfers" className="text-sm text-muted-foreground hover:text-primary flex items-center transition-colors w-fit">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Transfers
        </Link>
      </div>

      <PageHeader
        title={`Internal Transfer #${transfer.id}`}
        description={`Created on ${format(new Date(transfer.createdAt), "MMMM d, yyyy")}`}
        action={
          transfer.status !== "done" && transfer.status !== "canceled" ? (
            <Button
              onClick={handleValidate}
              disabled={validateMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20 shadow-lg"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              {validateMutation.isPending ? "Validating..." : "Validate Transfer"}
            </Button>
          ) : null
        }
      />

      {/* Meta cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card className="border-border/50 bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
            Status
          </div>
          <StatusBadge status={transfer.status} />
        </Card>

        <Card className="border-border/50 bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Warehouse className="w-3.5 h-3.5" />
            Warehouse
          </div>
          <p className="font-semibold text-sm">{row.warehouseName || <span className="text-muted-foreground">—</span>}</p>
        </Card>

        <Card className="border-border/50 bg-card p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <FileText className="w-3.5 h-3.5" />
            Reference
          </div>
          <p className="font-semibold text-sm font-mono">{transfer.referenceDocument || <span className="text-muted-foreground font-sans font-normal">None</span>}</p>
        </Card>
      </div>

      {/* Notes banner */}
      {row.notes && (
        <Card className="border-border/50 bg-amber-500/5 border-amber-500/20 mb-6 p-4">
          <div className="flex items-start gap-3">
            <FileText className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-600 mb-0.5">Transfer Notes</p>
              <p className="text-sm text-foreground/80">{row.notes}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Transfer lines */}
      <Card className="border-border/50 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-secondary/20 py-4">
          <CardTitle className="text-base flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-primary" />
            Transfer Lines
            <span className="ml-1 text-xs font-normal text-muted-foreground">({transfer.lines.length} item{transfer.lines.length !== 1 ? "s" : ""})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Product</TableHead>
                <TableHead>From Rack / Location</TableHead>
                <TableHead className="w-8"></TableHead>
                <TableHead>To Rack / Location</TableHead>
                <TableHead className="text-right">Qty</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfer.lines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No lines added.</TableCell>
                </TableRow>
              ) : (
                transfer.lines.map((line, i) => (
                  <TableRow key={i} className="hover:bg-black/[0.04] border-border/50">
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{line.productName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{line.productSku}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-300 text-xs font-medium">
                        {line.fromLocationName || <span className="text-muted-foreground">Unknown</span>}
                      </span>
                    </TableCell>
                    <TableCell>
                      <MoveRight className="w-4 h-4 text-muted-foreground/40" />
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium">
                        {line.toLocationName || <span className="text-muted-foreground">Unknown</span>}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-bold text-blue-600">{line.quantity}</TableCell>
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
