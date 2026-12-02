"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  X
} from "lucide-react";
import { BrandLockup } from "@/components/innkwise-brand";
import {
  FREE_HOOK_CONTEXT_KEY,
  hookPlatforms,
  hookTones,
  type GeneratedHook
} from "@/lib/hook-generator";

const INNKWISE_APP_URL = "https://app.innkwise.com";

function buildInnkwiseAuthHref(source: string) {
  const returnTo = `/dashboard?source=${source}`;
  return `${INNKWISE_APP_URL}/auth?mode=signup&returnTo=${encodeURIComponent(returnTo)}`;
}

type FormState = {
  topic: string;
  platform: (typeof hookPlatforms)[number];
  audience: string;
  angle: string;
  tone: (typeof hookTones)[number];
};

const initialForm: FormState = {
  topic: "",
  platform: "YouTube Shorts",
  audience: "",
  angle: "",
  tone: "Curiosity-driven"
};

const examples = [
  { type: "Contrarian", text: "Motivation is probably the reason your habits keep failing." },
  { type: "Specificity", text: "The first 20 minutes of your morning decide whether discipline wins today." },
  { type: "Open loop", text: "I stopped waiting to feel motivated—and one uncomfortable rule changed everything." }
];

const faqs = [
  ["Is the AI Hook Generator free?", "Yes. You can generate hooks without creating an account. A lightweight usage limit protects the public tool from abuse."],
  ["Do I need to sign up?", "No. Generate, copy and compare hooks first. You only need an account when you want to continue into Innkwise's full content workflow."],
  ["Can I use it for YouTube and Shorts?", "Yes. Select YouTube for long-form openings or YouTube Shorts for tighter, faster hooks."],
  ["Can I use it for Instagram Reels and TikTok?", "Yes. The generator adjusts hook length and delivery for each selected short-form platform."],
  ["How do I write a good video hook?", "Make the viewer's reason to continue immediately clear. Strong hooks combine relevance, specificity, tension and an honest promise of value."],
  ["Can I turn a hook into a complete script?", "Yes. Select a hook and continue with Innkwise to carry it into the existing script-generation workflow." ]
];

function capture(event: string, properties: Record<string, unknown> = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("innkwise:analytics", { detail: { event, tool_name: "ai_hook_generator", ...properties } }));
  }
}
export function AiHookGeneratorPage() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [hooks, setHooks] = useState<GeneratedHook[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [showTryInnkwise, setShowTryInnkwise] = useState(false);

  useEffect(() => {
    capture("free_tool_view");
  }, []);

  useEffect(() => {
    let hideTimer: number | undefined;
    const interval = window.setInterval(() => {
      setShowTryInnkwise(true);
      capture("try_innkwise_reminder_shown");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setShowTryInnkwise(false), 15_000);
    }, 60_000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(hideTimer);
    };
  }, []);

  const selectedHook = selectedIndex === null ? null : hooks[selectedIndex] ?? null;
  const canGenerate = form.topic.trim().length >= 3 && !loading;
  const resultLabel = hooks.length ? `${hooks.length} hooks for ${form.platform}` : "";

  const requestHooks = async (body: Record<string, unknown>) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 65_000);
    try {
      const response = await fetch("/api/hooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      const data = await response.json() as { hooks?: GeneratedHook[]; error?: string };
      if (!response.ok || !Array.isArray(data.hooks)) {
        throw new Error(data.error || "Hooks could not be generated. Please try again.");
      }
      return data.hooks;
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === "AbortError") {
        throw new Error("Generation took too long. Please try again.");
      }
      throw requestError;
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const generate = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!canGenerate) return;
    setLoading(true);
    setError("");
    setSelectedIndex(null);
    capture("hook_generation_started", { platform: form.platform });
    try {
      const generated = await requestHooks({ ...form, mode: "set" });
      setHooks(generated);
      capture("hook_generation_completed", { platform: form.platform, generation_count: generated.length });
      window.setTimeout(() => document.getElementById("hook-results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (generationError) {
      const message = generationError instanceof Error ? generationError.message : "Hooks could not be generated.";
      setError(message);
      capture("hook_generation_failed", { platform: form.platform, error_type: "request_failed" });
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string, key: string, event: string, properties: Record<string, unknown> = {}) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    capture(event, properties);
    window.setTimeout(() => setCopied((current) => current === key ? null : current), 1_800);
  };

  const preserveContext = () => {
    const hook = selectedHook ?? hooks[0];
    if (!hook) return;
    window.localStorage.setItem(FREE_HOOK_CONTEXT_KEY, JSON.stringify({ ...form, selectedHook: hook, createdAt: Date.now() }));
  };

  const prepareInnkwiseHandoff = (action: "continue" | "script") => {
    const hook = selectedHook ?? hooks[0];
    if (!hook) return;
    preserveContext();
    capture("innkwise_cta_clicked", { platform: form.platform, selected_hook_category: hook.type, cta: action });
    capture("signup_started", { source: "ai_hook_generator", platform: form.platform });
  };

  const trackTryInnkwise = () => {
    capture("try_innkwise_reminder_clicked");
  };

  const hookHandoffHref = buildInnkwiseAuthHref("ai-hook-generator");
  const reminderHref = buildInnkwiseAuthHref("ai-hook-generator-reminder");

  return (
    <main className="ik-free-tool min-h-screen overflow-hidden bg-[var(--ik-void)] text-[var(--ik-bone)]">
      <header className="border-b border-[var(--ik-line)] bg-[color:var(--ik-void)]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" aria-label="Innkwise home" className="flex items-center gap-3">
            <BrandLockup compact />
            <span className="font-semibold tracking-[-0.03em]">Innkwise</span>
          </Link>
          <a href={`${INNKWISE_APP_URL}/auth`} className="group inline-flex items-center gap-2 border border-[var(--ik-line)] px-4 py-2 text-sm font-medium text-[var(--ik-dim)] hover:border-[var(--ik-volt)] hover:text-[var(--ik-bone)]">
            Open Innkwise <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5" />
          </a>
        </div>
      </header>

      <section className="relative border-b border-[var(--ik-line)]">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(255,46,99,0.12),transparent_28%),radial-gradient(circle_at_85%_30%,rgba(212,255,0,0.08),transparent_24%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.82fr_1.18fr] lg:items-start lg:gap-16">
          <div className="lg:sticky lg:top-8">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--ik-volt)]">Free creator tool · No signup</p>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.06em] sm:text-6xl lg:text-7xl">Free AI hook generator for videos people keep watching.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--ik-dim)]">Turn one topic into 10 distinct hooks for YouTube videos, YouTube Shorts, Instagram Reels and TikTok—built for curiosity, clarity and honest retention.</p>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[var(--ik-dim)]">
              {["10 diverse hooks", "Copy-ready", "Powered by Innkwise"].map((item) => <span key={item} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[var(--ik-volt)]" />{item}</span>)}
            </div>
          </div>

          <form onSubmit={generate} className="border border-[var(--ik-line)] bg-[var(--ik-ink)] p-5 shadow-[12px_12px_0_rgba(255,46,99,0.12)] sm:p-8">
            <div className="border-b border-[var(--ik-line)] pb-5">
              <div><p className="text-sm font-semibold">Build your opening</p><p className="mt-1 text-xs text-[var(--ik-dim)]">Required fields are marked.</p></div>
            </div>

            <label className="mt-6 block text-sm font-medium" htmlFor="hook-topic">Topic <span className="text-[var(--ik-hot)]">*</span></label>
            <textarea id="hook-topic" required minLength={3} maxLength={280} rows={3} value={form.topic} onChange={(event) => setForm((current) => ({ ...current, topic: event.target.value }))} placeholder="e.g. Why discipline is more important than motivation" className="mt-2 w-full resize-none border border-[var(--ik-line)] bg-[var(--ik-void)] px-4 py-3.5 text-base text-[var(--ik-bone)] placeholder:text-[var(--ik-dim)] focus:outline-none" />

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">Platform
                <select value={form.platform} onChange={(event) => setForm((current) => ({ ...current, platform: event.target.value as FormState["platform"] }))} className="mt-2 h-12 w-full border border-[var(--ik-line)] bg-[var(--ik-void)] px-3 text-sm text-[var(--ik-bone)]">
                  {hookPlatforms.map((platform) => <option key={platform}>{platform}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">Tone
                <select value={form.tone} onChange={(event) => setForm((current) => ({ ...current, tone: event.target.value as FormState["tone"] }))} className="mt-2 h-12 w-full border border-[var(--ik-line)] bg-[var(--ik-void)] px-3 text-sm text-[var(--ik-bone)]">
                  {hookTones.map((tone) => <option key={tone}>{tone}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">Audience <span className="font-normal text-[var(--ik-dim)]">(optional)</span>
                <input maxLength={160} value={form.audience} onChange={(event) => setForm((current) => ({ ...current, audience: event.target.value }))} placeholder="Who is this content for?" className="mt-2 h-12 w-full border border-[var(--ik-line)] bg-[var(--ik-void)] px-4 text-sm text-[var(--ik-bone)] placeholder:text-[var(--ik-dim)]" />
              </label>
              <label className="block text-sm font-medium">Content angle <span className="font-normal text-[var(--ik-dim)]">(optional)</span>
                <input maxLength={240} value={form.angle} onChange={(event) => setForm((current) => ({ ...current, angle: event.target.value }))} placeholder="Your unique perspective" className="mt-2 h-12 w-full border border-[var(--ik-line)] bg-[var(--ik-void)] px-4 text-sm text-[var(--ik-bone)] placeholder:text-[var(--ik-dim)]" />
              </label>
            </div>
            {error ? <p role="alert" className="mt-5 border border-[color:var(--ik-hot)]/50 bg-[color:var(--ik-hot)]/10 px-4 py-3 text-sm text-[var(--ik-bone)]">{error}</p> : null}
            <button type="submit" disabled={!canGenerate} className="mt-6 flex h-14 w-full items-center justify-center gap-2 bg-[var(--ik-volt)] px-6 font-semibold text-[var(--ik-void)] hover:shadow-[5px_5px_0_var(--ik-hot)] disabled:cursor-not-allowed disabled:opacity-45">
              {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> Crafting 10 hooks…</> : "Generate Hooks — Free"}
            </button>
          </form>
        </div>
      </section>

      {hooks.length ? (
        <section id="hook-results" className="scroll-mt-6 border-b border-[var(--ik-line)] bg-[var(--ik-ink)] px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <div>
              <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ik-hot)]">Your results</p><h2 className="mt-3 text-3xl font-black sm:text-4xl">Choose the line you would actually say.</h2><p className="mt-2 text-sm text-[var(--ik-dim)]">{resultLabel} · Select one to carry it into Innkwise.</p></div>
            </div>

            <div className="mt-8 grid gap-3 lg:grid-cols-2">
              {hooks.map((hook, index) => {
                const isSelected = selectedIndex === index;
                return (
                  <article key={`${hook.type}-${index}`} className={`group relative min-h-[220px] overflow-hidden border p-5 transition-colors ${isSelected ? "border-[var(--ik-volt)] bg-[rgba(212,255,0,0.06)]" : "border-[var(--ik-line)] bg-[var(--ik-void)] hover:border-[rgba(212,255,0,0.45)]"}`}>
                    <div className={`transition duration-200 ${isSelected ? "pointer-events-none select-none blur-sm opacity-25" : ""}`} aria-hidden={isSelected}>
                      <button type="button" disabled={isSelected} aria-pressed={isSelected} onClick={() => { setSelectedIndex(index); capture("hook_selected", { platform: form.platform, selected_hook_category: hook.type }); }} className="w-full pr-20 text-left">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ik-hot)]">{String(index + 1).padStart(2, "0")} · {hook.type}</span>
                        <p className="mt-3 text-lg leading-7 text-[var(--ik-bone)]">{hook.text}</p>
                        <span className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--ik-dim)]"><span className="h-3 w-3 rounded-full border border-[var(--ik-dim)]" />Select hook</span>
                      </button>
                      <div className="absolute right-4 top-4">
                        <button type="button" disabled={isSelected} aria-label={`Copy ${hook.type} hook`} onClick={() => void copyText(hook.text, `hook-${index}`, "hook_copied", { platform: form.platform, hook_category: hook.type })} className="p-2 text-[var(--ik-dim)] hover:bg-[var(--ik-ink-raised)] hover:text-[var(--ik-bone)]">{copied === `hook-${index}` ? <Check className="h-4 w-4 text-[var(--ik-volt)]" /> : <Copy className="h-4 w-4" />}</button>
                      </div>
                    </div>
                    {isSelected ? (
                      <div className="absolute inset-0 z-10 flex flex-col items-stretch justify-center gap-3 bg-[rgba(5,5,8,0.28)] p-5 sm:p-7">
                        <a href={hookHandoffHref} onClick={() => prepareInnkwiseHandoff("script")} className="flex min-h-14 items-center justify-center gap-3 bg-[var(--ik-volt)] px-5 text-center text-base font-semibold text-[var(--ik-void)] hover:shadow-[4px_4px_0_var(--ik-hot)]">Turn my selected hook into a script <ArrowRight className="h-4 w-4 shrink-0" /></a>
                        <a href={hookHandoffHref} onClick={() => prepareInnkwiseHandoff("continue")} className="flex min-h-14 items-center justify-center border border-[var(--ik-line)] bg-[rgba(5,5,8,0.88)] px-5 text-base text-[var(--ik-bone)] hover:border-[var(--ik-hot)]">Continue creating with Innkwise →</a>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>

            <div className="mt-10 grid gap-8 border border-[var(--ik-volt)] bg-[var(--ik-void)] p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ik-volt)]">Your hook is only the beginning</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">Turn it into an entire content workflow.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ik-dim)]">Research the topic, develop the angle, write the complete script, build a production kit and plan the publishing strategy—all in one Innkwise workspace.</p></div>
              <div className="flex min-w-[260px] flex-col gap-3">
                <a href={hookHandoffHref} onClick={() => prepareInnkwiseHandoff("script")} className="flex h-12 items-center justify-center gap-2 bg-[var(--ik-volt)] px-5 font-semibold text-[var(--ik-void)] hover:shadow-[4px_4px_0_var(--ik-hot)]">Turn my selected hook into a script <ArrowRight className="h-4 w-4" /></a>
                <a href={hookHandoffHref} onClick={() => prepareInnkwiseHandoff("continue")} className="flex h-12 items-center justify-center border border-[var(--ik-line)] px-5 text-sm hover:border-[var(--ik-hot)]">Continue creating with Innkwise →</a>
                {selectedHook ? <p className="text-center text-xs text-[var(--ik-dim)]">Selected: {selectedHook.type}</p> : <p className="text-center text-xs text-[var(--ik-dim)]">Select a hook, or we’ll use the first one.</p>}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-5xl space-y-20">
          <div className="grid gap-8 md:grid-cols-[0.7fr_1.3fr]"><h2 className="text-3xl font-black">What is a video hook?</h2><p className="text-lg leading-8 text-[var(--ik-dim)]">A video hook is the opening moment that creates interest and gives someone a clear reason to keep watching. It can introduce a tension, challenge an assumption, make a specific promise or begin a story—but it should always connect honestly to what the video delivers.</p></div>
          <div><h2 className="text-3xl font-black">What makes a good video hook?</h2><div className="mt-7 grid gap-px border border-[var(--ik-line)] bg-[var(--ik-line)] sm:grid-cols-2 lg:grid-cols-3">{[["Curiosity", "Create a useful gap between what viewers know and what they want to understand."],["Relevance", "Make the opening immediately recognizable to the intended audience."],["Specificity", "Concrete details feel more credible and memorable than broad promises."],["Tension", "Show the conflict, obstacle or unanswered question driving the video."],["Unexpectedness", "Offer a fresh observation without resorting to deceptive shock value."],["Clear benefit", "Help viewers understand what they will learn, feel or be able to do."]].map(([title, description]) => <div key={title} className="bg-[var(--ik-void)] p-6"><h3 className="text-base font-semibold text-[var(--ik-bone)]">{title}</h3><p className="mt-2 text-sm leading-6 text-[var(--ik-dim)]">{description}</p></div>)}</div></div>
          <div><h2 className="text-3xl font-black">Hook examples</h2><div className="mt-7 grid gap-4 md:grid-cols-3">{examples.map((example) => <blockquote key={example.type} className="border-l-2 border-[var(--ik-hot)] bg-[var(--ik-ink)] p-6"><p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ik-hot)]">{example.type}</p><p className="mt-3 leading-7">“{example.text}”</p></blockquote>)}</div></div>
          <div className="grid gap-8 md:grid-cols-[0.7fr_1.3fr]"><h2 className="text-3xl font-black">How to use the AI Hook Generator</h2><ol className="grid gap-4">{["Enter the topic for your next video.","Select YouTube, Shorts, Instagram Reels or TikTok.","Optionally add your audience and unique angle.","Generate 10 psychologically distinct hooks.","Copy or select the strongest option.","Continue developing the idea inside Innkwise."].map((step, index) => <li key={step} className="flex gap-4 border-b border-[var(--ik-line)] pb-4 text-[var(--ik-dim)]"><span className="font-mono text-xs text-[var(--ik-volt)]">{String(index + 1).padStart(2, "0")}</span><span>{step}</span></li>)}</ol></div>
          <div><h2 className="text-3xl font-black">Frequently asked questions</h2><div className="mt-7 divide-y divide-[var(--ik-line)] border-y border-[var(--ik-line)]">{faqs.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold"><span>{question}</span><span className="text-[var(--ik-volt)] group-open:rotate-45">+</span></summary><p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--ik-dim)]">{answer}</p></details>)}</div></div>
        </div>
      </section>

      <footer className="border-t border-[var(--ik-line)] px-5 py-8 sm:px-8"><div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-[var(--ik-dim)] sm:flex-row sm:items-center sm:justify-between"><span className="flex items-center gap-2"><BrandLockup compact /> Innkwise · Creative Operating System</span><div className="flex gap-5"><a href={`${INNKWISE_APP_URL}/auth`}>Sign in</a><a href="https://innkwise.com/privacy">Privacy</a><a href="https://innkwise.com/terms">Terms</a></div></div></footer>

      {showTryInnkwise ? (
        <aside role="dialog" aria-label="Try Innkwise" className="fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm border border-[var(--ik-volt)] bg-[var(--ik-ink)] p-5 shadow-[8px_8px_0_rgba(255,46,99,0.35)]">
          <button type="button" aria-label="Dismiss Try Innkwise reminder" onClick={() => setShowTryInnkwise(false)} className="absolute right-3 top-3 p-2 text-[var(--ik-dim)] hover:text-[var(--ik-bone)]"><X className="h-4 w-4" /></button>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ik-hot)]">Keep creating</p>
          <h2 className="mt-2 pr-8 text-xl font-black">Turn your hooks into complete content.</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--ik-dim)]">Build scripts, research, production kits and publishing plans in one workspace.</p>
          <a href={reminderHref} onClick={trackTryInnkwise} className="mt-4 flex h-12 w-full items-center justify-center bg-[var(--ik-volt)] px-5 font-semibold text-[var(--ik-void)] hover:shadow-[4px_4px_0_var(--ik-hot)]">Try Innkwise</a>
        </aside>
      ) : null}
    </main>
  );
}
