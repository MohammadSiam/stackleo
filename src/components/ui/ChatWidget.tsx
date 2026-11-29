"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/i18n/I18nProvider";
import { SITE } from "@/lib/site";

type Message = { role: "user" | "model"; text: string };

const MAX_CHARS = 600;
const MAX_HISTORY = 12;
const STORE_KEY = "stackleo-chat";
const KEEP_MESSAGES = 50;

// The visitor's id and past messages stay in this browser, so reopening the chat shows them
type Stored = { visitorId: string; messages: Message[] };

function readStore(): Stored | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    if (typeof value?.visitorId !== "string" || !Array.isArray(value.messages))
      return null;
    const messages = (value.messages as Message[]).filter(
      (m) => (m?.role === "user" || m?.role === "model") && typeof m.text === "string" && m.text,
    );
    return { visitorId: value.visitorId, messages };
  } catch {
    return null;
  }
}

function writeStore(store: Stored) {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ ...store, messages: store.messages.slice(-KEEP_MESSAGES) }),
    );
  } catch {
    // Private mode or full storage: the chat still works, it just isn't remembered
  }
}

// Time zones of the EEA, Switzerland and the UK, where the free Gemini tier may not be offered
const NON_EEA_EUROPE =
  /^Europe\/(Moscow|Istanbul|Kyiv|Kiev|Minsk|Belgrade|Sarajevo|Skopje|Podgorica|Tirane|Chisinau|Kaliningrad|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov|Simferopol)$/;
function inRestrictedRegion(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    return (
      (tz.startsWith("Europe/") && !NON_EEA_EUROPE.test(tz)) ||
      /^Atlantic\/(Canary|Madeira|Azores|Reykjavik)$/.test(tz)
    );
  } catch {
    return false;
  }
}

// Turns plain URLs in a reply into links; everything else stays text
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-orange-500 break-all"
          >
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part.replace(/\*\*/g, "")}</Fragment>
        ),
      )}
    </>
  );
}

export default function ChatWidget() {
  const { isDark } = useTheme();
  const { t, lang } = useI18n();
  const c = t.chat;
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Groups this visit's questions into one conversation in the admin log
  const conversationId = useRef<string | null>(null);
  const visitorId = useRef<string | null>(null);

  // Decided on the client only: the time zone and saved chat are unknown during server rendering
  useEffect(() => {
    const id = window.setTimeout(() => {
      setAllowed(!inRestrictedRegion());
      const saved = readStore();
      if (saved) {
        visitorId.current = saved.visitorId;
        setMessages(saved.messages);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, notice]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function ask(question: string) {
    const text = question.trim().slice(0, MAX_CHARS);
    if (!text || busy) return;
    // Everything stays on screen; only the latest messages go to the model as context
    const shown: Message[] = [...messages, { role: "user" as const, text }];
    const history = shown.slice(-MAX_HISTORY);
    setMessages([...shown, { role: "model", text: "" }]);
    setInput("");
    setNotice(null);
    setBusy(true);
    conversationId.current ??= crypto.randomUUID();
    visitorId.current ??= crypto.randomUUID();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history[0].role === "user" ? history : history.slice(1),
          conversationId: conversationId.current,
          visitorId: visitorId.current,
          lang,
        }),
      });
      if (!res.ok || !res.body) {
        const { error } = await res.json().catch(() => ({ error: "" }));
        throw new Error(error === "rate" ? "rate" : "error");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...shown, { role: "model", text: reply }]);
      }
      if (!reply.trim()) throw new Error("error");
      writeStore({
        visitorId: visitorId.current,
        messages: [...shown, { role: "model", text: reply }],
      });
    } catch (err) {
      setMessages(shown);
      setNotice(
        err instanceof Error && err.message === "rate" ? c.rate : c.error,
      );
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    void ask(input);
  }

  if (!allowed) return null;

  const panel = isDark
    ? "bg-ink-800 border-white/10 text-white"
    : "bg-white border-gray-200 text-gray-900";
  const bubbleUser = "grad-bg text-white rounded-2xl rounded-br-md";
  const bubbleBot = isDark
    ? "bg-white/[0.06] text-white/90 rounded-2xl rounded-bl-md"
    : "bg-gray-100 text-gray-800 rounded-2xl rounded-bl-md";
  const whatsappText = encodeURIComponent(t.lenden.whatsappText);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? c.close : c.open}
        aria-expanded={open}
        title={c.open}
        className="w-12 h-12 rounded-full flex items-center justify-center text-white grad-bg glow shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
      >
        {open ? (
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z" />
          </svg>
        )}
      </button>

      {/* Rendered on <body>, so the panel sits above the nav and everything else */}
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="chat-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[1000] bg-black/40"
              aria-hidden="true"
            />
          )}
          {open && (
            <motion.div
              key="chat-panel"
              role="dialog"
              aria-label={c.title}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className={`fixed z-[1001] flex flex-col overflow-hidden border shadow-2xl
              inset-0 sm:inset-auto sm:bottom-5 sm:right-20 sm:w-[380px] sm:h-[min(580px,calc(100vh-40px))] sm:rounded-2xl ${panel}`}
            >
              <div className="flex items-center gap-3 px-4 py-3 grad-bg text-white">
                <div className="flex-1 min-w-0">
                  <div className="font-display font-bold leading-tight">
                    {c.title}
                  </div>
                  <div className="text-xs text-white/85 truncate">
                    {c.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={c.close}
                  className="p-1.5 rounded-lg hover:bg-white/15"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>

              <div
                ref={listRef}
                className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 text-sm leading-relaxed"
                aria-live="polite"
              >
                <div className={`max-w-[85%] px-3.5 py-2.5 ${bubbleBot}`}>
                  {c.greeting}
                </div>

                {messages.length === 0 && (
                  <div className="flex flex-wrap gap-2">
                    {c.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void ask(s)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                          isDark
                            ? "border-orange-500/30 text-orange-300 hover:bg-orange-500/10"
                            : "border-orange-200 text-orange-700 hover:bg-orange-50"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[85%] px-3.5 py-2.5 whitespace-pre-wrap ${m.role === "user" ? `self-end ${bubbleUser}` : bubbleBot}`}
                  >
                    {m.text ? (
                      <Linkified text={m.text} />
                    ) : (
                      <span className="inline-flex gap-1 py-1" aria-label="…">
                        {[0, 1, 2].map((d) => (
                          <span
                            key={d}
                            className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce"
                            style={{ animationDelay: `${d * 0.15}s` }}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                ))}

                {notice && (
                  <div className="text-xs text-orange-500">{notice}</div>
                )}
              </div>

              <div
                className={`px-3 pt-2 pb-3 border-t ${isDark ? "border-white/10" : "border-gray-100"}`}
              >
                <a
                  href={`${SITE.whatsapp}?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center text-xs font-semibold text-green-600 hover:underline mb-2"
                >
                  {c.whatsapp} →
                </a>
                <form onSubmit={onSubmit} className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) =>
                      setInput(e.target.value.slice(0, MAX_CHARS))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void ask(input);
                      }
                    }}
                    rows={1}
                    placeholder={c.placeholder}
                    aria-label={c.placeholder}
                    className={`flex-1 resize-none rounded-xl border px-3 py-2.5 text-sm outline-none max-h-28 ${
                      isDark
                        ? "bg-white/[0.05] border-white/10 placeholder:text-white/35 focus:border-orange-500/60"
                        : "bg-gray-50 border-gray-200 focus:border-orange-400"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={busy || !input.trim()}
                    aria-label={c.send}
                    className="h-10 w-10 shrink-0 rounded-xl grad-bg text-white flex items-center justify-center disabled:opacity-40"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />
                    </svg>
                  </button>
                </form>
                <p
                  className={`mt-2 text-[0.68rem] text-center ${isDark ? "text-white/40" : "text-gray-400"}`}
                >
                  {c.privacy}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
