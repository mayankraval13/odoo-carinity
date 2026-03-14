import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Boxes, ArrowRight, Mail, Lock, RotateCcw,
  Package, Warehouse, BarChart3, ShieldCheck,
  CheckCircle2, ChevronRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "otp-email" | "otp-code" | "password";

const FEATURES = [
  { icon: Package, label: "Real-time inventory tracking" },
  { icon: Warehouse, label: "Multi-warehouse management" },
  { icon: BarChart3, label: "Analytics & reporting" },
  { icon: ShieldCheck, label: "Secure role-based access" },
];

function OtpInput({ value, onChange, disabled }: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split("").concat(Array(6).fill("")).slice(0, 6);

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      inputs.current[i - 1]?.focus();
    }
  };

  const handleChange = (i: number, v: string) => {
    const ch = v.replace(/\D/, "").slice(-1);
    const next = [...digits];
    next[i] = ch;
    const joined = next.join("").replace(/\s/g, "");
    onChange(joined);
    if (ch && i < 5) setTimeout(() => inputs.current[i + 1]?.focus(), 0);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted) { onChange(pasted); inputs.current[Math.min(pasted.length, 5)]?.focus(); }
    e.preventDefault();
  };

  return (
    <div className="flex gap-2 justify-center">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={el => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          disabled={disabled}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKey(i, e)}
          onPaste={handlePaste}
          className={`w-11 text-center text-xl font-bold border-2 rounded-xl outline-none transition-all
            ${d ? "border-primary bg-primary/5 text-primary" : "border-border bg-white text-foreground"}
            focus:border-primary focus:ring-2 focus:ring-primary/20
            disabled:opacity-50 disabled:cursor-not-allowed`}
          style={{ height: "52px" }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [mode, setMode] = useState<AuthMode>("otp-email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCooldown]);

  const loginSuccess = (token: string) => {
    localStorage.setItem("token", token);
    setLocation("/dashboard");
  };

  const handleSendOtp = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMode("otp-code");
      setResendCooldown(60);
      if (data.devOtp) {
        setDevOtp(data.devOtp);
        toast({ title: "Dev mode — OTP shown below", description: "In production, this arrives by email." });
      } else {
        toast({ title: "Code sent!", description: `Check ${email} for your 6-digit code.` });
      }
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      loginSuccess(data.token);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Invalid code", description: err.message });
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    if (!email || !password) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      loginSuccess(data.token);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Login failed", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex overflow-hidden">

      {/* ── Left branding panel ─────────────────────────────── */}
      <div className="hidden lg:flex w-[480px] shrink-0 flex-col relative overflow-hidden bg-[#0f4c2c]">
        <div className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-400/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-600/20 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col h-full px-12 py-12">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center border border-white/20">
              <Boxes className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-white text-xl tracking-tight">CoreInventory</span>
          </div>

          <div className="mb-auto">
            <h2 className="text-4xl font-display font-bold text-white leading-tight mb-4">
              Manage your<br />inventory with<br />
              <span className="text-emerald-300">confidence.</span>
            </h2>
            <p className="text-emerald-100/70 text-base leading-relaxed max-w-xs">
              Real-time stock tracking, multi-warehouse support, and AI-powered operations — all in one place.
            </p>
          </div>

          <div className="space-y-3 mt-12 mb-8">
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-emerald-300" />
                </div>
                <span className="text-emerald-100/80 text-sm">{label}</span>
              </div>
            ))}
          </div>

          <p className="text-emerald-100/40 text-xs">© 2026 CoreInventory · Secure · Private</p>
        </div>
      </div>

      {/* ── Right form panel ──────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center bg-background px-6">
        <div className="w-full max-w-md">

          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-primary/15 rounded-lg flex items-center justify-center">
              <Boxes className="w-5 h-5 text-primary" />
            </div>
            <span className="font-display font-bold text-foreground text-lg">CoreInventory</span>
          </div>

          <AnimatePresence mode="wait">

            {mode === "otp-email" && (
              <motion.div
                key="otp-email"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}
              >
                <div className="mb-8">
                  <h1 className="text-3xl font-display font-bold text-foreground mb-2">Welcome back</h1>
                  <p className="text-muted-foreground">Sign in with a one-time email code</p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="name@company.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleSendOtp()}
                        className="pl-9 h-12 border-border focus:border-primary"
                        autoFocus
                      />
                    </div>
                  </div>

                  <Button
                    className="w-full h-12 font-semibold text-sm gap-2 shadow-lg shadow-primary/20"
                    onClick={handleSendOtp}
                    disabled={loading || !email}
                  >
                    {loading ? "Sending code…" : "Send one-time code"}
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </Button>

                  <div className="relative flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">or</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  <Button
                    variant="outline"
                    className="w-full h-12 font-medium text-sm gap-2"
                    onClick={() => setMode("password")}
                  >
                    <Lock className="w-4 h-4" />
                    Sign in with password
                  </Button>
                </div>

                <p className="text-center mt-8 text-sm text-muted-foreground">
                  No account?{" "}
                  <Link href="/register" className="text-primary font-medium hover:underline">Create one</Link>
                </p>
              </motion.div>
            )}

            {mode === "otp-code" && (
              <motion.div
                key="otp-code"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}
              >
                <div className="mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-5">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <h1 className="text-3xl font-display font-bold text-foreground mb-2">Check your email</h1>
                  <p className="text-muted-foreground text-sm">
                    We sent a 6-digit code to <strong className="text-foreground">{email}</strong>
                  </p>
                </div>

                {devOtp && (
                  <div className="mb-5 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                    <p className="text-amber-800 text-xs">
                      Dev mode · Your code is <strong className="font-mono text-sm tracking-widest">{devOtp}</strong>
                    </p>
                  </div>
                )}

                <div className="space-y-6">
                  <OtpInput value={otp} onChange={setOtp} disabled={loading} />

                  <Button
                    className="w-full h-12 font-semibold gap-2 shadow-lg shadow-primary/20"
                    onClick={handleVerifyOtp}
                    disabled={loading || otp.length !== 6}
                  >
                    {loading ? "Verifying…" : "Verify & Sign in"}
                    {!loading && <ChevronRight className="w-4 h-4" />}
                  </Button>

                  <div className="flex items-center justify-between text-sm">
                    <button
                      onClick={() => { setMode("otp-email"); setOtp(""); setDevOtp(null); }}
                      className="text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Change email
                    </button>

                    {resendCooldown > 0 ? (
                      <span className="text-muted-foreground">Resend in {resendCooldown}s</span>
                    ) : (
                      <button
                        onClick={handleSendOtp}
                        className="text-primary font-medium hover:underline"
                      >
                        Resend code
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {mode === "password" && (
              <motion.div
                key="password"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}
              >
                <div className="mb-8">
                  <h1 className="text-3xl font-display font-bold text-foreground mb-2">Sign in</h1>
                  <p className="text-muted-foreground">Use your email and password</p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-email">Email address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="pw-email"
                        type="email"
                        placeholder="name@company.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="pl-9 h-12 border-border focus:border-primary"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pw">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="pw"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handlePasswordLogin()}
                        className="pl-9 h-12 border-border focus:border-primary"
                      />
                    </div>
                  </div>

                  <Button
                    className="w-full h-12 font-semibold gap-2 shadow-lg shadow-primary/20"
                    onClick={handlePasswordLogin}
                    disabled={loading || !email || !password}
                  >
                    {loading ? "Signing in…" : "Sign in"}
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </Button>

                  <div className="relative flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">or</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  <Button
                    variant="outline"
                    className="w-full h-12 font-medium text-sm gap-2"
                    onClick={() => { setMode("otp-email"); setPassword(""); }}
                  >
                    <Mail className="w-4 h-4" />
                    Sign in with email code instead
                  </Button>
                </div>

                <p className="text-center mt-8 text-sm text-muted-foreground">
                  No account?{" "}
                  <Link href="/register" className="text-primary font-medium hover:underline">Create one</Link>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
