import { Link } from "wouter";
import { useGetInventorySummary } from "@workspace/api-client-react";
import { PageHeader } from "@/components/PageHeader";
import { FullPageLoader } from "@/components/Loader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine, ArrowRightLeft,
  TrendingUp, Truck, ChevronRight, BarChart3, Activity,
} from "lucide-react";
import { motion } from "framer-motion";
import { MovementTypeBadge } from "@/components/ui/badge-custom";
import { format } from "date-fns";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar,
} from "recharts";

const fadeUp = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } };
const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };

const STATUS_COLORS: Record<string, string> = {
  done:     "#10b981",
  ready:    "#3b82f6",
  waiting:  "#f59e0b",
  draft:    "#6b7280",
  canceled: "#ef4444",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-xl text-xs">
      <p className="font-semibold mb-1 text-foreground">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>{p.name}: <span className="font-bold">{p.value}</span></p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { data: summary, isLoading, isError } = useGetInventorySummary();

  if (isLoading) return <FullPageLoader />;
  if (isError || !summary) return <div className="text-red-500">Failed to load dashboard data.</div>;

  const s = summary as any;

  // Chart data
  const deliveryPieData = Object.entries(s.deliveriesByStatus ?? {})
    .filter(([, v]) => (v as number) > 0)
    .map(([status, count]) => ({ name: status.charAt(0).toUpperCase() + status.slice(1), value: count as number, status }));

  const receiptPieData = Object.entries(s.receiptsByStatus ?? {})
    .filter(([, v]) => (v as number) > 0)
    .map(([status, count]) => ({ name: status.charAt(0).toUpperCase() + status.slice(1), value: count as number, status }));

  const overviewBarData = [
    { name: "Receipts",   Total: s.totalReceipts ?? 0,   Done: s.doneReceipts ?? 0,   Pending: s.pendingReceipts ?? 0 },
    { name: "Deliveries", Total: s.totalDeliveries ?? 0, Done: s.doneDeliveries ?? 0, Pending: s.pendingDeliveries ?? 0 },
    { name: "Transfers",  Total: s.totalTransfers ?? 0,  Done: 0,                     Pending: s.pendingTransfers ?? 0 },
  ];

  const movementChartData: any[] = s.movementsByDay?.length
    ? s.movementsByDay
    : [
        { day: "Mon", inbound: 0, outbound: 0 },
        { day: "Tue", inbound: 0, outbound: 0 },
        { day: "Wed", inbound: 0, outbound: 0 },
        { day: "Thu", inbound: 0, outbound: 0 },
        { day: "Fri", inbound: 0, outbound: 0 },
        { day: "Sat", inbound: 0, outbound: 0 },
        { day: "Sun", inbound: 0, outbound: 0 },
      ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Real-time overview of your inventory operations."
      />

      {/* ── Hero Nav Cards ─────────────────────────────────────── */}
      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Receipts card */}
        <motion.div variants={fadeUp}>
          <Link href="/operations/receipts">
            <div className="group relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent p-6 cursor-pointer hover:border-emerald-500/40 hover:from-emerald-500/15 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/10">
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-emerald-500/5 to-transparent" />
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/30">
                      <ArrowDownToLine className="w-5 h-5 text-emerald-600" />
                    </div>
                    <span className="text-sm font-semibold text-emerald-600 uppercase tracking-wider">Receipts</span>
                  </div>
                  <div className="flex items-end gap-4">
                    <div>
                      <p className="text-4xl font-display font-bold text-foreground">{s.totalReceipts ?? 0}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Total orders</p>
                    </div>
                    <div className="mb-1">
                      <p className="text-xl font-bold text-emerald-600">{s.doneReceipts ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                    <div className="mb-1">
                      <p className="text-xl font-bold text-amber-600">{s.pendingReceipts ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Pending</p>
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-emerald-600/50 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-emerald-600/70 group-hover:text-emerald-600 transition-colors">
                <span>Go to Receipts</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          </Link>
        </motion.div>

        {/* Deliveries card */}
        <motion.div variants={fadeUp}>
          <Link href="/operations/deliveries">
            <div className="group relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent p-6 cursor-pointer hover:border-blue-500/40 hover:from-blue-500/15 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/10">
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br from-blue-500/5 to-transparent" />
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-2.5 rounded-xl bg-blue-500/20 border border-blue-500/30">
                      <Truck className="w-5 h-5 text-blue-600" />
                    </div>
                    <span className="text-sm font-semibold text-blue-600 uppercase tracking-wider">Deliveries</span>
                  </div>
                  <div className="flex items-end gap-4">
                    <div>
                      <p className="text-4xl font-display font-bold text-foreground">{s.totalDeliveries ?? 0}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Total orders</p>
                    </div>
                    <div className="mb-1">
                      <p className="text-xl font-bold text-emerald-600">{s.doneDeliveries ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                    <div className="mb-1">
                      <p className="text-xl font-bold text-amber-600">{s.pendingDeliveries ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Pending</p>
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-blue-600/50 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-blue-600/70 group-hover:text-blue-600 transition-colors">
                <span>Go to Deliveries</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          </Link>
        </motion.div>
      </motion.div>

      {/* ── KPI Strip ─────────────────────────────────────────── */}
      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { title: "Total Products",     value: summary.totalProducts,     icon: Package,         color: "text-primary",       bg: "bg-primary/10",     border: "border-primary/20" },
          { title: "Low Stock",          value: summary.lowStockProducts,  icon: AlertTriangle,   color: "text-red-500",       bg: "bg-red-50",         border: "border-red-200" },
          { title: "Pending Receipts",   value: summary.pendingReceipts,   icon: ArrowDownToLine, color: "text-emerald-600",   bg: "bg-emerald-50",     border: "border-emerald-200" },
          { title: "Pending Deliveries", value: summary.pendingDeliveries, icon: ArrowUpFromLine, color: "text-blue-600",      bg: "bg-blue-50",        border: "border-blue-200" },
          { title: "Pending Transfers",  value: summary.pendingTransfers,  icon: ArrowRightLeft,  color: "text-amber-600",     bg: "bg-amber-50",       border: "border-amber-200" },
        ].map((kpi, i) => (
          <motion.div key={i} variants={fadeUp}>
            <Card className={`border ${kpi.border} bg-card hover-elevate`}>
              <CardContent className="p-4">
                <div className={`inline-flex p-2 rounded-lg ${kpi.bg} mb-2`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <p className="text-2xl font-display font-bold">{kpi.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{kpi.title}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Charts Row 1 ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Movement volume chart (2/3 width) */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="lg:col-span-2">
          <Card className="border-border/50 bg-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="w-4 h-4 text-primary" />
                Inbound vs Outbound — Last 7 Days
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[260px] pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={movementChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gInbound" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gOutbound" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="inbound"  name="Inbound"  stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#gInbound)" />
                  <Area type="monotone" dataKey="outbound" name="Outbound" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#gOutbound)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Delivery status donut */}
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <Card className="border-border/50 bg-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="w-4 h-4 text-blue-600" />
                Delivery Status
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[260px] flex items-center justify-center">
              {deliveryPieData.length === 0 ? (
                <p className="text-muted-foreground text-sm">No deliveries yet</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deliveryPieData}
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {deliveryPieData.map((entry, index) => (
                        <Cell key={index} fill={STATUS_COLORS[entry.status] ?? "#6b7280"} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ── Charts Row 2 ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Operations overview bar chart (2/3) */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="lg:col-span-2">
          <Card className="border-border/50 bg-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="w-4 h-4 text-primary" />
                Operations Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[260px] pb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overviewBarData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Total"   name="Total"   fill="#6366f1" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Done"    name="Done"    fill="#10b981" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Pending" name="Pending" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent movements */}
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <Card className="border-border/50 bg-card flex flex-col h-full">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="w-4 h-4 text-primary" />
                Recent Movements
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-auto max-h-[260px]">
              {summary.recentMovements.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-sm">No movements yet</div>
              ) : (
                <div className="divide-y divide-border/50">
                  {summary.recentMovements.map(m => (
                    <div key={m.id} className="px-4 py-3 flex items-center justify-between hover:bg-black/[0.04] transition-colors">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-medium text-sm truncate">{m.productName ?? "Unknown"}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(m.createdAt), "MMM d, HH:mm")}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                        <span className={`font-bold text-sm ${m.quantity > 0 ? "text-emerald-600" : "text-red-500"}`}>
                          {m.quantity > 0 ? "+" : ""}{m.quantity}
                        </span>
                        <MovementTypeBadge type={m.movementType} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
