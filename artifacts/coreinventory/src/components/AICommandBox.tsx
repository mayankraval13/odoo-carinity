import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp, Lightbulb, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type StepStatus = "pending" | "running" | "done" | "error";

interface Step {
  index: number;
  label: string;
  detail: string;
  status: StepStatus;
}

interface StreamEvent {
  type: string;
  index?: number;
  total?: number;
  label?: string;
  detail?: string;
  message?: string;
  summary?: string;
  stepType?: string;
  steps?: string[];
}

const EXAMPLE_PROMPTS = [
  "Add 2 products: Laptop (Electronics, 30 units) and iPhone (Electronics, 10 units)",
  "Create a warehouse called 'South Hub' with racks: Rack A, Rack B, Freezer",
  "Create a receipt from supplier TechWorld for 50 MacBooks to Main Warehouse",
  "Create a delivery of 5 Laptops from Main Warehouse to customer John Doe",
  "Transfer 10 iPhones from Rack A to Rack B in Main Warehouse",
];

export function AICommandBox() {
  const [prompt, setPrompt] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [thinkingMsg, setThinkingMsg] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [steps, thinkingMsg, isDone]);

  const reset = () => {
    setSteps([]);
    setThinkingMsg("");
    setSummary("");
    setError("");
    setIsDone(false);
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || isRunning) return;
    reset();
    setIsRunning(true);
    setShowExamples(false);

    try {
      const response = await fetch("/api/ai/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) throw new Error(`Server error: ${response.status}`);

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            handleEvent(JSON.parse(line.slice(6)));
          } catch { /* ignore malformed */ }
        }
      }
    } catch (err: any) {
      setError(err.message ?? "Unexpected error");
    } finally {
      setIsRunning(false);
    }
  };

  const handleEvent = (event: StreamEvent) => {
    switch (event.type) {
      case "thinking":
        setThinkingMsg(event.message ?? "Processing…");
        break;
      case "plan":
        setThinkingMsg(`Planning ${event.total} operation${(event.total ?? 0) !== 1 ? "s" : ""}…`);
        break;
      case "step_start":
        setSteps(prev => {
          const exists = prev.find(s => s.index === event.index!);
          if (exists) return prev.map(s => s.index === event.index ? { ...s, status: "running" } : s);
          return [...prev, { index: event.index!, label: formatStepType(event.stepType ?? ""), detail: "", status: "running" }];
        });
        break;
      case "step_done":
        setSteps(prev => prev.map(s =>
          s.index === event.index ? { ...s, label: event.label ?? s.label, detail: event.detail ?? "", status: "done" } : s
        ));
        break;
      case "step_error":
        setSteps(prev => prev.map(s =>
          s.index === event.index ? { ...s, label: event.label ?? s.label, detail: event.detail ?? "", status: "error" } : s
        ));
        break;
      case "done":
        setSummary(event.summary ?? "All operations completed.");
        setIsDone(true);
        setThinkingMsg("");
        break;
      case "error":
        setError(event.message ?? "An error occurred");
        setThinkingMsg("");
        break;
    }
  };

  const formatStepType = (type: string) =>
    type.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const hasActivity = steps.length > 0 || thinkingMsg || isDone || error;

  return (
    <div className="absolute bottom-0 left-0 right-0 z-40 flex flex-col items-center pointer-events-none px-6 pb-5">

      {/* ── Execution log panel (slides up above the input) ── */}
      <AnimatePresence>
        {hasActivity && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="pointer-events-auto w-full max-w-2xl mb-3"
          >
            <div className="rounded-2xl border border-border/60 bg-card shadow-2xl shadow-gray-300/80 overflow-hidden">
              <div ref={logRef} className="max-h-64 overflow-y-auto p-4 space-y-2 font-mono text-xs">
                {thinkingMsg && (
                  <div className="flex items-center gap-2 text-primary animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{thinkingMsg}</span>
                  </div>
                )}

                {steps.map(step => (
                  <motion.div
                    key={step.index}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-start gap-2"
                  >
                    <div className="mt-0.5 shrink-0">
                      {step.status === "running" && <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />}
                      {step.status === "done"    && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {step.status === "error"   && <XCircle className="w-3.5 h-3.5 text-red-500" />}
                      {step.status === "pending" && <div className="w-3.5 h-3.5 rounded-full border border-muted-foreground/30" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={`font-medium ${step.status === "done" ? "text-foreground" : step.status === "error" ? "text-red-500" : "text-muted-foreground"}`}>
                        {step.label}
                      </span>
                      {step.detail && (
                        <p className="text-muted-foreground/60 text-[10px] mt-0.5 truncate">{step.detail}</p>
                      )}
                    </div>
                  </motion.div>
                ))}

                {error && (
                  <div className="flex items-center gap-2 text-red-500 bg-red-500/10 rounded-lg px-3 py-2">
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {isDone && (
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 mt-1"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-emerald-600">DONE!</span>
                      <span className="text-emerald-600/70 text-[11px]">{summary}</span>
                    </div>
                    <button
                      onClick={() => { reset(); setPrompt(""); }}
                      className="text-muted-foreground hover:text-foreground transition-colors ml-2 shrink-0"
                      title="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Example prompts (slides up above the input bar) ── */}
      <AnimatePresence>
        {showExamples && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto w-full max-w-2xl mb-3"
          >
            <div className="rounded-2xl border border-border/60 bg-card shadow-xl shadow-gray-200/80 p-3 space-y-1.5">
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => { setPrompt(ex); setShowExamples(false); textareaRef.current?.focus(); }}
                  className="w-full text-left text-xs px-3 py-2 rounded-lg hover:bg-black/[0.06] text-muted-foreground hover:text-foreground transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main input bar ── */}
      <div className="pointer-events-auto w-full max-w-2xl">
        <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card shadow-2xl shadow-gray-200/80 px-4 py-3">
          {/* Left icon / examples toggle */}
          <button
            onClick={() => setShowExamples(v => !v)}
            className={`shrink-0 p-1.5 rounded-lg transition-colors ${showExamples ? "text-primary bg-primary/15" : "text-muted-foreground hover:text-foreground hover:bg-black/[0.06]"}`}
            title="Example prompts"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          {/* Sparkles label */}
          <Sparkles className="w-4 h-4 text-primary/60 shrink-0" />

          {/* Input */}
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={e => {
              setPrompt(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask CoreInventory AI to add products, create receipts, deliveries…"
            rows={1}
            disabled={isRunning}
            className="flex-1 resize-none bg-transparent text-sm placeholder:text-muted-foreground/50 focus:outline-none disabled:opacity-50 leading-5 max-h-28 overflow-y-auto"
            style={{ height: "20px" }}
          />

          {/* Send button */}
          <button
            onClick={handleSubmit}
            disabled={!prompt.trim() || isRunning}
            className="shrink-0 p-2 rounded-xl bg-primary text-primary-foreground disabled:opacity-30 hover:bg-primary/90 transition-all active:scale-95"
            title="Run command (Ctrl+Enter)"
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-center text-[10px] text-muted-foreground/40 mt-1.5">
          Press <kbd className="font-mono">Ctrl+Enter</kbd> to run · AI can make mistakes, always verify
        </p>
      </div>
    </div>
  );
}
