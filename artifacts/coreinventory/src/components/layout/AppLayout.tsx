import { ReactNode, useState, useRef, useEffect, useCallback } from "react";
import { AICommandBox } from "@/components/AICommandBox";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard, Package, Warehouse, ArrowDownToLine,
  ArrowUpFromLine, ArrowRightLeft, SlidersHorizontal,
  History, Settings, Boxes, BarChart3, Bell, Search,
  LogOut, AlertTriangle, X, ChevronRight, Package2,
  ArrowRightLeft as TransferIcon, ClipboardList,
} from "lucide-react";
import { useGetMe } from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { useLocation as useWouterLocation } from "wouter";

// ── Types ─────────────────────────────────────────────────────────

interface LowStockItem {
  id: number;
  name: string;
  sku: string;
  available: number;
}

interface SearchResult {
  id: number;
  type: string;
  url: string;
  label: string;
  sku?: string;
}

interface SearchResults {
  products: SearchResult[];
  warehouses: SearchResult[];
  receipts: SearchResult[];
  deliveries: SearchResult[];
  transfers: SearchResult[];
}

// ── Nav definition ─────────────────────────────────────────────────

const ALL_NAV_ITEMS = [
  { title: "Dashboard",    url: "/dashboard",             icon: LayoutDashboard },
  { title: "Products",     url: "/products",              icon: Package },
  { title: "Warehouses",   url: "/warehouses",            icon: Warehouse },
  { title: "Stocks",       url: "/stocks",                icon: BarChart3 },
  { title: "Receipts",     url: "/operations/receipts",   icon: ArrowDownToLine },
  { title: "Deliveries",   url: "/operations/deliveries", icon: ArrowUpFromLine },
  { title: "Transfers",    url: "/operations/transfers",  icon: ArrowRightLeft },
  { title: "Adjustments",  url: "/operations/adjustments",icon: SlidersHorizontal },
  { title: "Move History", url: "/movements",             icon: History },
  { title: "Settings",     url: "/settings",              icon: Settings },
];

const TYPE_ICON: Record<string, typeof Package2> = {
  product: Package2,
  warehouse: Warehouse,
  receipt: ArrowDownToLine,
  delivery: ArrowUpFromLine,
  transfer: TransferIcon,
};

const TYPE_LABEL: Record<string, string> = {
  product: "Products",
  warehouse: "Warehouses",
  receipt: "Receipts",
  delivery: "Deliveries",
  transfer: "Transfers",
};

// ── NavItem ────────────────────────────────────────────────────────

function NavItem({ item, active }: { item: typeof ALL_NAV_ITEMS[0]; active: boolean }) {
  return (
    <Link href={item.url}>
      <div className={`
        flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
        transition-all duration-150 cursor-pointer select-none
        ${active
          ? "bg-primary text-white shadow-sm shadow-primary/30"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        }
      `}>
        <item.icon className="w-[18px] h-[18px] shrink-0" />
        <span>{item.title}</span>
      </div>
    </Link>
  );
}

// ── NotificationPanel ──────────────────────────────────────────────

function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { data: lowStock, isLoading } = useQuery<LowStockItem[]>({
    queryKey: ["low-stock-notifications"],
    queryFn: async () => {
      const res = await fetch("/api/stocks/low-stock");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 30_000,
  });

  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-full mt-2 w-80 bg-white border border-border rounded-2xl shadow-xl z-50 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span className="font-semibold text-sm">Low Stock Alerts</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-secondary rounded-lg text-muted-foreground transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {isLoading ? (
          <div className="px-4 py-6 text-center text-muted-foreground text-sm">Checking stock levels…</div>
        ) : !lowStock || lowStock.length === 0 ? (
          <div className="px-4 py-6 text-center">
            <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-2">
              <Package2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-sm font-medium text-foreground">All stock levels are healthy!</p>
            <p className="text-xs text-muted-foreground mt-0.5">No products are running low.</p>
          </div>
        ) : (
          lowStock.map(item => (
            <Link key={item.id} href={`/products/${item.id}`}>
              <div
                className="px-4 py-3 flex items-center gap-3 hover:bg-secondary/40 transition-colors border-b border-border/50 last:border-0 cursor-pointer"
                onClick={onClose}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  item.available === 0 ? "bg-red-50 border border-red-200" : "bg-amber-50 border border-amber-200"
                }`}>
                  <AlertTriangle className={`w-4 h-4 ${item.available === 0 ? "text-red-500" : "text-amber-600"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.sku}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    item.available === 0
                      ? "bg-red-100 text-red-600"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {item.available === 0 ? "Out" : `${item.available} left`}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {lowStock && lowStock.length > 0 && (
        <Link href="/stocks">
          <div
            className="px-4 py-3 flex items-center justify-between text-xs font-semibold text-primary hover:bg-secondary/30 transition-colors cursor-pointer"
            onClick={onClose}
          >
            <span>View all stock levels</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </Link>
      )}
    </motion.div>
  );
}

// ── GlobalSearch ───────────────────────────────────────────────────

function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [, navigate] = useWouterLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: results, isFetching } = useQuery<SearchResults>({
    queryKey: ["global-search", query],
    queryFn: async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: query.length >= 2,
    staleTime: 10_000,
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const allResults: SearchResult[] = results
    ? [
        ...results.products,
        ...results.warehouses,
        ...results.receipts,
        ...results.deliveries,
        ...results.transfers,
      ]
    : [];

  const grouped: Record<string, SearchResult[]> = {};
  for (const r of allResults) {
    if (!grouped[r.type]) grouped[r.type] = [];
    grouped[r.type].push(r);
  }

  const handleSelect = (url: string) => {
    navigate(url);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={containerRef} className="relative hidden md:flex items-center">
      <Search className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search anything…"
        className="pl-9 pr-4 py-2 text-sm bg-white border border-border rounded-xl outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 w-56 text-foreground placeholder:text-muted-foreground transition-all"
      />

      <AnimatePresence>
        {open && query.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full mt-2 w-80 bg-white border border-border rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            {isFetching && allResults.length === 0 ? (
              <div className="px-4 py-4 text-center text-sm text-muted-foreground">Searching…</div>
            ) : allResults.length === 0 ? (
              <div className="px-4 py-4 text-center text-sm text-muted-foreground">No results for "{query}"</div>
            ) : (
              <div className="max-h-80 overflow-y-auto py-1">
                {Object.entries(grouped).map(([type, items]) => {
                  const Icon = TYPE_ICON[type] ?? Package2;
                  return (
                    <div key={type}>
                      <p className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-secondary/20">
                        {TYPE_LABEL[type] ?? type}
                      </p>
                      {items.map(item => (
                        <button
                          key={`${item.type}-${item.id}`}
                          onClick={() => handleSelect(item.url)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/40 transition-colors text-left"
                        >
                          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5 text-primary" />
                          </div>
                          <span className="text-sm text-foreground truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── AppLayout ──────────────────────────────────────────────────────

export default function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: user } = useGetMe();
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const pageTitle = ALL_NAV_ITEMS.find(item =>
    location === item.url || (location.startsWith(item.url) && item.url !== "/")
  )?.title ?? "Dashboard";

  const { data: lowStock } = useQuery<LowStockItem[]>({
    queryKey: ["low-stock-notifications"],
    queryFn: async () => {
      const res = await fetch("/api/stocks/low-stock");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const lowStockCount = lowStock?.length ?? 0;
  const toggleNotif = useCallback(() => setNotifOpen(v => !v), []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white">

      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <aside className="w-[220px] shrink-0 flex flex-col h-full bg-white overflow-hidden">

        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 pt-7 pb-8">
          <div className="w-8 h-8 bg-primary/15 rounded-lg flex items-center justify-center shrink-0">
            <Boxes className="w-5 h-5 text-primary" />
          </div>
          <span className="font-display font-bold text-[17px] text-foreground tracking-tight">CoreInventory</span>
        </div>

        {/* Nav items — flat, no section labels */}
        <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto scrollbar-hide">
          {ALL_NAV_ITEMS.map(item => (
            <NavItem
              key={item.title}
              item={item}
              active={location === item.url || (location.startsWith(item.url) && item.url !== "/")}
            />
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-border px-4 py-4 flex items-center gap-3">
          <Avatar className="h-8 w-8 shrink-0 bg-primary/15 border border-primary/20">
            <AvatarFallback className="bg-transparent text-primary font-bold text-sm">
              {user?.name?.charAt(0).toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{user?.name ?? "Loading..."}</p>
            <p className="text-[10px] text-muted-foreground truncate">{user?.email ?? ""}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            title="Logout"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col bg-background rounded-tl-3xl h-screen overflow-hidden shadow-[-4px_0_20px_rgba(0,0,0,0.06)]">

        {/* Topbar */}
        <header className="flex items-center gap-4 px-8 py-5 shrink-0 border-b border-border/60 bg-background">
          <h1 className="font-display font-bold text-2xl text-foreground mr-auto">{pageTitle}</h1>

          {/* Global search */}
          <GlobalSearch />

          {/* Notification bell */}
          <div className="relative">
            <button
              onClick={toggleNotif}
              className={`relative p-2 rounded-xl border transition-colors ${
                notifOpen
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-white border-border hover:border-primary/30"
              }`}
            >
              <Bell className="w-4 h-4" />
              {lowStockCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {lowStockCount > 9 ? "9+" : lowStockCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <NotificationPanel onClose={() => setNotifOpen(false)} />
              )}
            </AnimatePresence>
          </div>

          {/* User avatar only — no name */}
          <Avatar className="h-9 w-9 bg-primary/15 border border-primary/20 shrink-0 cursor-pointer">
            <AvatarFallback className="bg-transparent text-primary font-bold text-sm">
              {user?.name?.charAt(0).toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto scrollbar-hide px-8 py-6 pb-32">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="max-w-6xl mx-auto w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <AICommandBox />
      </div>
    </div>
  );
}
