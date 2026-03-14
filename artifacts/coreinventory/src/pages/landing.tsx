import { Link } from "wouter";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import {
  Boxes,
  ArrowRight,
  Package,
  Warehouse,
  BarChart3,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowRightLeft,
  SlidersHorizontal,
  History,
  Zap,
  ShieldCheck,
  Globe,
  CheckCircle,
  Star,
  ChevronRight,
  TrendingUp,
  Users,
  Clock,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ── Helpers ────────────────────────────────────────────────────────

function FadeIn({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ── Data ──────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Package,
    title: "Product Management",
    desc: "Manage your full product catalog with SKUs, categories, cost prices, and units of measure — all in one place.",
    color: "emerald",
  },
  {
    icon: Warehouse,
    title: "Multi-Warehouse",
    desc: "Run operations across multiple warehouses with rack-level location tracking and zone management.",
    color: "blue",
  },
  {
    icon: ArrowDownToLine,
    title: "Receipts & Inbound",
    desc: "Track supplier deliveries from draft to done with a status-based workflow and kanban board view.",
    color: "violet",
  },
  {
    icon: ArrowUpFromLine,
    title: "Outbound Deliveries",
    desc: "Fulfill customer orders or warehouse-to-warehouse transfers with complete traceability.",
    color: "orange",
  },
  {
    icon: ArrowRightLeft,
    title: "Internal Transfers",
    desc: "Move stock between racks and zones within a warehouse with zero stock discrepancy.",
    color: "pink",
  },
  {
    icon: SlidersHorizontal,
    title: "Inventory Adjustments",
    desc: "Correct stock levels after audits or counts. Every change is logged in the movement ledger.",
    color: "teal",
  },
  {
    icon: BarChart3,
    title: "Real-time Stocks",
    desc: "See live available and free-to-use quantities per warehouse, calculated from the movement ledger.",
    color: "amber",
  },
  {
    icon: Zap,
    title: "AI Command Box",
    desc: "Create products, warehouses, receipts, and deliveries using plain English commands.",
    color: "cyan",
  },
];

const STATS = [
  { value: "100%", label: "Ledger-based accuracy", icon: CheckCircle },
  { value: "8+", label: "Operation types", icon: ArrowRightLeft },
  { value: "Real-time", label: "Stock visibility", icon: TrendingUp },
  { value: "AI-powered", label: "Command interface", icon: Zap },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Set up your warehouses",
    desc: "Create warehouses with racks and zones. Assign locations to organize your physical space digitally.",
  },
  {
    step: "02",
    title: "Add your products",
    desc: "Import or create your product catalog with SKUs, categories, and cost prices.",
  },
  {
    step: "03",
    title: "Record movements",
    desc: "Log receipts, deliveries, transfers, and adjustments. Every event is tracked in the central ledger.",
  },
  {
    step: "04",
    title: "Monitor in real time",
    desc: "Check live stock levels per warehouse, spot low-stock alerts, and view full move history.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "CoreInventory replaced our spreadsheets overnight. The kanban views for receipts made our warehouse team 3× faster.",
    name: "Sarah Chen",
    role: "Operations Manager",
    initial: "S",
  },
  {
    quote:
      "The AI command box is magic. I just type 'create a receipt for 50 units of Widget A' and it's done.",
    name: "Marcus Webb",
    role: "Supply Chain Lead",
    initial: "M",
  },
  {
    quote:
      "Having real-time stock ledger across 5 warehouses in one dashboard is a game changer for our business.",
    name: "Priya Nair",
    role: "COO",
    initial: "P",
  },
];

const COLOR_MAP: Record<string, string> = {
  emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
  blue: "bg-blue-50 border-blue-200 text-blue-700",
  violet: "bg-violet-50 border-violet-200 text-violet-700",
  orange: "bg-orange-50 border-orange-200 text-orange-700",
  pink: "bg-pink-50 border-pink-200 text-pink-700",
  teal: "bg-teal-50 border-teal-200 text-teal-700",
  amber: "bg-amber-50 border-amber-200 text-amber-700",
  cyan: "bg-cyan-50 border-cyan-200 text-cyan-700",
};

// ── Navbar ──────────────────────────────────────────────────────────

function Navbar() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 flex items-center border-b border-white/10 bg-[#0a3520]/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto w-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center border border-white/20">
            <Boxes
              className="w-4.5 h-4.5 text-white"
              style={{ width: 18, height: 18 }}
            />
          </div>
          <span className="font-display font-bold text-white text-[17px] tracking-tight">
            CoreInventory
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-sm text-white/70">
          <a href="#features" className="hover:text-white transition-colors">
            Features
          </a>
          <a
            href="#how-it-works"
            className="hover:text-white transition-colors"
          >
            How it works
          </a>
          <a
            href="#testimonials"
            className="hover:text-white transition-colors"
          >
            Testimonials
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button
              variant="ghost"
              className="text-white/80 hover:text-white hover:bg-white/10 h-9 text-sm"
            >
              Sign in
            </Button>
          </Link>
          <Link href="/register">
            <Button className="bg-white text-[#0a3520] hover:bg-white/90 h-9 text-sm font-semibold shadow-lg">
              Get started
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

// ── Hero ────────────────────────────────────────────────────────────

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center bg-[#0a3520] overflow-hidden pt-16">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-emerald-700/10 rounded-full blur-[80px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-24 w-full">
        <div className="max-w-3xl">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-8"
          >
            <Zap className="w-3.5 h-3.5" />
            AI-powered inventory management
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="font-display font-bold text-5xl md:text-6xl lg:text-7xl text-white leading-[1.08] tracking-tight mb-6"
          >
            Inventory control, <span className="text-emerald-400">finally</span>{" "}
            done right.
          </motion.h1>

          {/* Sub */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.15 }}
            className="text-white/60 text-lg md:text-xl leading-relaxed mb-10 max-w-2xl"
          >
            CoreInventory is a full-stack inventory platform with
            multi-warehouse support, real-time stock ledger, AI commands, and
            kanban operations — built for modern supply chains.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22 }}
            className="flex flex-wrap gap-4"
          >
            <Link href="/register">
              <Button
                size="lg"
                className="bg-emerald-500 hover:bg-emerald-400 text-white font-semibold h-13 px-8 shadow-xl shadow-emerald-900/40 gap-2 text-base"
                style={{ height: 52 }}
              >
                Start for free
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="lg"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 hover:border-white/30 h-13 px-8 text-base font-medium"
                style={{ height: 52 }}
              >
                Sign in
              </Button>
            </Link>
          </motion.div>

          {/* Social proof strip */}
          {/* <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex items-center gap-5 mt-12 text-white/40 text-sm"
          >
            <div className="flex items-center gap-1.5">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span>5.0 rating</span>
            </div>
            <div className="w-px h-4 bg-white/20" />
            <span><strong className="text-white/70">No credit card</strong> required</span>
            <div className="w-px h-4 bg-white/20" />
            <span><strong className="text-white/70">Free</strong> to get started</span>
          </motion.div> */}
        </div>

        {/* Dashboard preview card */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-16 relative"
        >
          <div className="relative rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden shadow-2xl shadow-black/50">
            {/* Fake browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-white/[0.03]">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-amber-500/60" />
                <div className="w-3 h-3 rounded-full bg-green-500/60" />
              </div>
              <div className="flex-1 mx-4 h-6 bg-white/5 rounded-md flex items-center px-3">
                <span className="text-white/30 text-xs font-mono">
                  app.coreinventory.com/dashboard
                </span>
              </div>
            </div>

            {/* Mock dashboard */}
            <div className="flex h-72 md:h-80">
              {/* Sidebar */}
              <div className="w-40 shrink-0 bg-white/[0.04] border-r border-white/10 p-3 space-y-1 hidden md:block">
                {[
                  { icon: BarChart3, label: "Dashboard", active: true },
                  { icon: Package, label: "Products" },
                  { icon: Warehouse, label: "Warehouses" },
                  { icon: ArrowDownToLine, label: "Receipts" },
                  { icon: ArrowUpFromLine, label: "Deliveries" },
                  { icon: History, label: "History" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs ${item.active ? "bg-emerald-500/25 text-emerald-300" : "text-white/40"}`}
                  >
                    <item.icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </div>
                ))}
              </div>
              {/* Content */}
              <div className="flex-1 p-5 overflow-hidden">
                <p className="text-white/80 font-semibold text-sm mb-4">
                  Dashboard
                </p>
                {/* KPI strip */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
                  {[
                    { label: "Products", value: "248" },
                    { label: "Warehouses", value: "5" },
                    { label: "Receipts", value: "1,204" },
                    { label: "Stock Moves", value: "8,942" },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white/[0.06] rounded-lg p-2.5 border border-white/[0.08]"
                    >
                      <p className="text-white/40 text-[10px]">{kpi.label}</p>
                      <p className="text-white font-bold text-lg leading-tight">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>
                {/* Chart placeholder */}
                <div className="bg-white/[0.04] rounded-lg border border-white/[0.08] h-24 flex items-end px-3 pb-3 gap-1.5">
                  {[35, 55, 42, 68, 52, 78, 61, 85, 72, 90, 65, 88].map(
                    (h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-emerald-500/40 rounded-sm"
                        style={{ height: `${h}%` }}
                      />
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* Glow under card */}
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-3/4 h-12 bg-emerald-500/20 blur-2xl rounded-full" />
        </motion.div>
      </div>
    </section>
  );
}

// ── Stats ───────────────────────────────────────────────────────────

function Stats() {
  return (
    <section className="bg-white border-y border-border">
      <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-2 md:grid-cols-4 gap-8">
        {STATS.map((stat, i) => (
          <FadeIn key={stat.label} delay={i * 0.08}>
            <div className="text-center">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-3">
                <stat.icon className="w-5 h-5 text-primary" />
              </div>
              <p className="font-display font-bold text-3xl text-foreground mb-1">
                {stat.value}
              </p>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

// ── Features ────────────────────────────────────────────────────────

function Features() {
  return (
    <section id="features" className="bg-background py-24">
      <div className="max-w-6xl mx-auto px-6">
        <FadeIn>
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
              Everything you need
            </span>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-foreground mb-4">
              Built for the full
              <br />
              inventory lifecycle
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              From receiving goods to dispatching orders — every operation
              covered with a clean, modern interface.
            </p>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => {
            const colorClass = COLOR_MAP[f.color] ?? COLOR_MAP.emerald;
            return (
              <FadeIn key={f.title} delay={i * 0.05}>
                <div className="bg-white border border-border rounded-2xl p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all group">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-4 ${colorClass}`}
                  >
                    <f.icon
                      className="w-4.5 h-4.5"
                      style={{ width: 18, height: 18 }}
                    />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2 text-sm">
                    {f.title}
                  </h3>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </FadeIn>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ── How it works ────────────────────────────────────────────────────

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-white py-24 border-t border-border"
    >
      <div className="max-w-6xl mx-auto px-6">
        <FadeIn>
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
              Simple to start
            </span>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-foreground mb-4">
              Up and running in minutes
            </h2>
            <p className="text-muted-foreground text-lg max-w-lg mx-auto">
              No complex setup. No lengthy onboarding. Just a clean workflow
              from day one.
            </p>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((step, i) => (
            <FadeIn key={step.step} delay={i * 0.1}>
              <div className="relative">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div
                    className="hidden lg:block absolute top-8 left-full w-full h-px bg-border z-0 -translate-y-1/2"
                    style={{
                      left: "calc(100% - 24px)",
                      width: "calc(100% - 24px)",
                    }}
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 absolute right-0 top-1/2 -translate-y-1/2" />
                  </div>
                )}
                <div className="relative z-10 flex items-center gap-3 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0">
                    <span className="font-display font-bold text-primary text-lg">
                      {step.step}
                    </span>
                  </div>
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Testimonials ────────────────────────────────────────────────────

function Testimonials() {
  return (
    <section
      id="testimonials"
      className="bg-background py-24 border-t border-border"
    >
      <div className="max-w-6xl mx-auto px-6">
        <FadeIn>
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4 border border-primary/20">
              Loved by teams
            </span>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-foreground mb-4">
              What our users say
            </h2>
          </div>
        </FadeIn>

        <div className="grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <FadeIn key={t.name} delay={i * 0.1}>
              <div className="bg-white border border-border rounded-2xl p-6 flex flex-col gap-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
                <p className="text-foreground text-sm leading-relaxed flex-1">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-3 pt-2 border-t border-border">
                  <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center shrink-0">
                    <span className="font-bold text-primary text-sm">
                      {t.initial}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">
                      {t.name}
                    </p>
                    <p className="text-muted-foreground text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Feature Highlight (AI) ──────────────────────────────────────────

function AiHighlight() {
  return (
    <section className="bg-[#0a3520] py-24 overflow-hidden relative">
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-400/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <FadeIn>
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-6">
              AI-powered
            </span>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-white leading-tight mb-6">
              Just type what
              <br />
              you need done.
            </h2>
            <p className="text-white/60 text-lg leading-relaxed mb-8">
              The AI command box understands natural language. No forms, no
              clicks — just describe the operation and it's done.
            </p>
            <div className="space-y-3">
              {[
                "Create a receipt for 200 units of Widget A from Supplier B",
                "Adjust inventory: reduce SmartWatch by 5 units",
                "Transfer 50 units of Product X from Rack A to Rack C",
              ].map((cmd) => (
                <div
                  key={cmd}
                  className="flex items-start gap-3 bg-white/[0.06] border border-white/10 rounded-xl px-4 py-3"
                >
                  <Zap className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span className="text-white/70 text-sm font-mono">{cmd}</span>
                </div>
              ))}
            </div>
          </FadeIn>

          <FadeIn delay={0.15}>
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-white/50 text-xs">
                  AI Command Box — always available
                </span>
              </div>
              <div className="space-y-3 mb-5">
                <div className="bg-white/5 rounded-xl px-4 py-3">
                  <p className="text-white/40 text-[10px] mb-1">You</p>
                  <p className="text-white/80 text-sm">
                    Add a new warehouse called "North Hub" in Chicago
                  </p>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                  <p className="text-emerald-400 text-[10px] mb-1">
                    CoreInventory AI
                  </p>
                  <p className="text-white/80 text-sm">
                    ✓ Warehouse "North Hub" created in Chicago. Want me to add
                    locations to it?
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl px-4 py-3">
                  <p className="text-white/40 text-[10px] mb-1">You</p>
                  <p className="text-white/80 text-sm">
                    Yes, add 3 racks: A1, A2, A3
                  </p>
                </div>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                  <p className="text-emerald-400 text-[10px] mb-1">
                    CoreInventory AI
                  </p>
                  <p className="text-white/80 text-sm">
                    ✓ Added Rack A1, A2, A3 to North Hub. All set!
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-xl px-4 py-2.5">
                <Zap className="w-4 h-4 text-emerald-400" />
                <span className="text-white/30 text-sm flex-1">
                  Ask CoreInventory AI anything…
                </span>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

// ── CTA ─────────────────────────────────────────────────────────────

function CTA() {
  return (
    <section className="bg-background py-24 border-t border-border">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <FadeIn>
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-8">
            <Boxes className="w-7 h-7 text-primary" />
          </div>
          <h2 className="font-display font-bold text-4xl md:text-5xl text-foreground mb-5">
            Ready to take control
            <br />
            of your inventory?
          </h2>
          <p className="text-muted-foreground text-lg mb-10">
            Join teams using CoreInventory to track stock, manage warehouses,
            and streamline operations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button
                size="lg"
                className="font-semibold gap-2 px-8 h-13 shadow-xl shadow-primary/20 text-base w-full sm:w-auto"
                style={{ height: 52 }}
              >
                Get started for free
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button
                size="lg"
                variant="outline"
                className="px-8 h-13 text-base w-full sm:w-auto"
                style={{ height: 52 }}
              >
                Sign in to your account
              </Button>
            </Link>
          </div>
          <div className="flex items-center justify-center gap-6 mt-10 text-sm text-muted-foreground">
            {[
              { icon: ShieldCheck, text: "Secure by default" },
              { icon: Clock, text: "No setup time" },
              { icon: Lock, text: "Your data, your control" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5">
                <Icon className="w-4 h-4 text-primary" />
                {text}
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

// ── Footer ──────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="bg-white border-t border-border py-10">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
            <Boxes className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display font-bold text-foreground text-sm">
            CoreInventory
          </span>
        </div>
        <p className="text-muted-foreground text-xs">
          © 2026 CoreInventory. By Aastha, Mayank, Rudra. Thank you!
        </p>
        <div className="flex items-center gap-5 text-xs text-muted-foreground">
          <Link
            href="/login"
            className="hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="hover:text-foreground transition-colors"
          >
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}

// ── Page ────────────────────────────────────────────────────────────

export default function Landing() {
  return (
    <div className="min-h-screen font-sans">
      <Navbar />
      <Hero />
      <Stats />
      <Features />
      <HowItWorks />
      <Testimonials />
      <AiHighlight />
      <CTA />
      <Footer />
    </div>
  );
}
