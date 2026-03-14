import { useRoute, Link } from "wouter";
import { useGetProduct, useGetProductStock } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, MapPin, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const id = parseInt(params?.id || "0");

  const { data: product, isLoading: productLoading } = useGetProduct(id, { query: { enabled: !!id } });
  const { data: stock, isLoading: stockLoading } = useGetProductStock(id, { query: { enabled: !!id } });

  if (productLoading || stockLoading) return <FullPageLoader />;
  if (!product) return <div className="p-8 text-center text-red-500">Product not found.</div>;

  const totalStock = stock?.reduce((acc, curr) => acc + curr.quantity, 0) || 0;

  return (
    <div>
      <div className="mb-6">
        <Link href="/products" className="text-sm text-muted-foreground hover:text-primary flex items-center transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Products
        </Link>
      </div>

      <PageHeader 
        title={product.name} 
        description={`SKU: ${product.sku} • Unit: ${product.unitOfMeasure}`}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-border/50 bg-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
              <PackageOpen className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Stock</p>
              <h3 className="text-3xl font-display font-bold text-foreground">{totalStock}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50 bg-card overflow-hidden">
        <CardHeader className="border-b border-border/50 bg-secondary/20">
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary" /> Stock by Location
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-secondary/10">
              <TableRow className="hover:bg-transparent border-border/50">
                <TableHead>Warehouse</TableHead>
                <TableHead>Location</TableHead>
                <TableHead className="text-right">Quantity Available</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stock?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-32 text-center text-muted-foreground">No stock found for this product.</TableCell>
                </TableRow>
              ) : (
                stock?.map((loc) => (
                  <TableRow key={loc.locationId} className="hover:bg-black/[0.04] border-border/50">
                    <TableCell className="font-medium">{loc.warehouseName}</TableCell>
                    <TableCell className="text-muted-foreground">{loc.locationName}</TableCell>
                    <TableCell className="text-right font-bold text-emerald-600">{loc.quantity}</TableCell>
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
