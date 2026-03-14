import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import "@/lib/fetch-interceptor"; // Import the fetch override globally

import AppLayout from "@/components/layout/AppLayout";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Products from "@/pages/products/index";
import ProductDetail from "@/pages/products/detail";
import Warehouses from "@/pages/warehouses/index";
import WarehouseDetail from "@/pages/warehouses/detail";
import Receipts from "@/pages/operations/receipts/index";
import ReceiptDetail from "@/pages/operations/receipts/detail";
import Deliveries from "@/pages/operations/deliveries/index";
import DeliveryDetail from "@/pages/operations/deliveries/detail";
import Transfers from "@/pages/operations/transfers/index";
import TransferDetail from "@/pages/operations/transfers/detail";
import Adjustments from "@/pages/operations/adjustments/index";
import AdjustmentDetail from "@/pages/operations/adjustments/detail";
import Movements from "@/pages/movements";
import Stocks from "@/pages/stocks/index";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const token = localStorage.getItem("token");
  if (!token) return <Redirect to="/login" />;
  
  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      
      <Route path="/products" component={() => <ProtectedRoute component={Products} />} />
      <Route path="/products/:id" component={() => <ProtectedRoute component={ProductDetail} />} />
      
      <Route path="/warehouses" component={() => <ProtectedRoute component={Warehouses} />} />
      <Route path="/warehouses/:id" component={() => <ProtectedRoute component={WarehouseDetail} />} />
      
      <Route path="/operations/receipts" component={() => <ProtectedRoute component={Receipts} />} />
      <Route path="/operations/receipts/:id" component={() => <ProtectedRoute component={ReceiptDetail} />} />
      
      <Route path="/operations/deliveries" component={() => <ProtectedRoute component={Deliveries} />} />
      <Route path="/operations/deliveries/:id" component={() => <ProtectedRoute component={DeliveryDetail} />} />
      
      <Route path="/operations/transfers" component={() => <ProtectedRoute component={Transfers} />} />
      <Route path="/operations/transfers/:id" component={() => <ProtectedRoute component={TransferDetail} />} />
      
      <Route path="/operations/adjustments" component={() => <ProtectedRoute component={Adjustments} />} />
      <Route path="/operations/adjustments/:id" component={() => <ProtectedRoute component={AdjustmentDetail} />} />
      
      <Route path="/movements" component={() => <ProtectedRoute component={Movements} />} />
      <Route path="/stocks" component={() => <ProtectedRoute component={Stocks} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} />} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
