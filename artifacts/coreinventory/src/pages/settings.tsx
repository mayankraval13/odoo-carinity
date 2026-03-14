import { useGetMe, useGetSuppliers, useGetCustomers } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User, Users, Truck } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function SettingsPage() {
  const { data: user } = useGetMe();
  const { data: suppliers } = useGetSuppliers();
  const { data: customers } = useGetCustomers();

  return (
    <div className="space-y-8">
      <PageHeader title="Settings & Contacts" description="Manage your profile, suppliers, and customer databases." />
      
      <Card className="border-border/50 bg-card max-w-2xl">
        <CardHeader className="border-b border-border/50">
          <CardTitle className="flex items-center gap-2"><User className="w-5 h-5 text-primary" /> Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="p-6 flex items-center gap-6">
          <Avatar className="h-20 w-20 border-2 border-primary/20 bg-primary/10">
            <AvatarFallback className="bg-transparent text-primary text-2xl font-bold">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="text-xl font-bold text-foreground">{user?.name}</h3>
            <p className="text-muted-foreground mb-4">{user?.email}</p>
            <div className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-xs font-medium inline-block">
              Administrator
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border/50 bg-card">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="flex items-center gap-2"><Truck className="w-5 h-5 text-primary" /> Registered Suppliers</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-secondary/10">
                <TableRow className="border-border/50"><TableHead>Name</TableHead><TableHead>Email</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {suppliers?.map(s => (
                  <TableRow key={s.id} className="border-border/50">
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.email || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="flex items-center gap-2"><Users className="w-5 h-5 text-primary" /> Registered Customers</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-secondary/10">
                <TableRow className="border-border/50"><TableHead>Name</TableHead><TableHead>Email</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {customers?.map(c => (
                  <TableRow key={c.id} className="border-border/50">
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.email || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
