"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Check,
  Droplet,
  HeartPulse,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api";

interface ChatbotMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: Date;
}

const SUGGESTED_QUESTIONS = [
  "Who can donate blood?",
  "How should I prepare for blood donation?",
  "What happens during blood donation?",
  "What should I do after donating blood?",
  "How often can I donate blood?",
  "What are the different blood groups?",
];

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function Chatbot() {
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const requestControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping]);

  useEffect(
    () => () => {
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    },
    [],
  );

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isTyping) return;

    const userMessage: ChatbotMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      text,
      timestamp: new Date(),
    };

    setMessages((currentMessages) => [...currentMessages, userMessage]);
    setInput("");
    setError(null);
    setIsTyping(true);
    const controller = new AbortController();
    requestControllerRef.current = controller;
    const conversation = [
      ...messages.map(({ role, text: content }) => ({ role, content })),
      { role: "user" as const, content: text },
    ].slice(-12);

    try {
      const response = await api.fetchWithBearer("/api/chat", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
        signal: controller.signal,
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The chatbot returned an unreadable response. Please try again.");
      }

      if (!isRecord(payload)) {
        throw new Error("The chatbot returned an invalid response. Please try again.");
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to use the AI Blood Donation Assistant.");
        }
        throw new Error(
          typeof payload.error === "string" ? payload.error : "Unable to get a response. Please try again.",
        );
      }
      if (typeof payload.reply !== "string" || !payload.reply.trim()) {
        throw new Error("The chatbot returned an empty response. Please try again.");
      }

      const answer = payload.reply;
      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          text: answer,
          timestamp: new Date(),
        },
      ]);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to reach the AI assistant. Please try again.",
      );
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
        setIsTyping(false);
      }
    }
  };

  const clearConversation = () => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    setMessages([]);
    setIsTyping(false);
    setInput("");
    setError(null);
    setIsClearDialogOpen(false);
    textareaRef.current?.focus();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <>
      <section
        aria-label="AI Blood Donation Assistant"
        className="mx-auto flex h-[min(760px,calc(100svh-128px))] min-h-[560px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_rgba(80,35,35,0.10)] sm:rounded-3xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-crimson-50 text-crimson-700">
              <Droplet className="size-6 fill-current" aria-hidden="true" />
              <Sparkles
                className="absolute -right-1 -top-1 size-4 rounded-full bg-white p-0.5 text-amber-500"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                AI Blood Donation Assistant
              </h1>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Available to help
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsClearDialogOpen(true)}
            disabled={messages.length === 0 && !isTyping}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-600 transition hover:border-crimson-200 hover:bg-crimson-50 hover:text-crimson-700 disabled:cursor-not-allowed disabled:opacity-45 sm:px-4"
            aria-label="Clear conversation"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Clear chat</span>
          </button>
        </header>

        <div
          className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-7"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center py-3">
              <div className="mb-6 text-center sm:mb-8">
                <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-crimson-50 text-crimson-700 sm:size-16">
                  <HeartPulse className="size-7 sm:size-8" aria-hidden="true" />
                </div>
                <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Hello! I&apos;m your Blood Donation Assistant.
                </p>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                  Ask me anything about blood donation, donor eligibility, preparation, the donation
                  process, or aftercare.
                </p>
              </div>

              <div className="mb-3 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                <MessageCircle className="size-4" aria-hidden="true" />
                Suggested questions
              </div>
              <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => {
                      setInput(question);
                      textareaRef.current?.focus();
                    }}
                    className="group flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-medium leading-5 text-slate-700 transition hover:border-crimson-200 hover:bg-crimson-50/60 hover:text-crimson-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500"
                  >
                    {question}
                    <span className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-crimson-500">
                      <Check className="size-4 opacity-0 group-hover:opacity-100" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-6">
              {messages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <article
                    key={message.id}
                    className={`flex animate-[fadeUp_220ms_ease-out] gap-3 ${
                      isUser ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                        isUser
                          ? "bg-slate-100 text-slate-600"
                          : "bg-crimson-50 text-crimson-700"
                      }`}
                      aria-hidden="true"
                    >
                      {isUser ? (
                        <UserRound className="size-4" />
                      ) : (
                        <Bot className="size-4" />
                      )}
                    </div>
                    <div className={`flex min-w-0 max-w-[88%] flex-col ${isUser ? "items-end" : "items-start"}`}>
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-6 sm:text-[15px] ${
                          isUser
                            ? "rounded-tr-md bg-crimson-600 text-white"
                            : "rounded-tl-md border border-slate-100 bg-slate-50 text-slate-700"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.text}</p>
                      </div>
                      <time
                        dateTime={message.timestamp.toISOString()}
                        className="mt-1.5 px-1 text-[11px] text-slate-400"
                      >
                        {formatTime(message.timestamp)}
                      </time>
                    </div>
                  </article>
                );
              })}

              {isTyping && (
                <div className="flex animate-[fadeUp_220ms_ease-out] gap-3" role="status" aria-label="Assistant is typing">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-crimson-50 text-crimson-700">
                    <Bot className="size-4" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-100 bg-slate-50 px-4 py-4">
                    <span className="size-2 animate-bounce rounded-full bg-crimson-400 [animation-delay:-0.3s]" />
                    <span className="size-2 animate-bounce rounded-full bg-crimson-400 [animation-delay:-0.15s]" />
                    <span className="size-2 animate-bounce rounded-full bg-crimson-400" />
                    <span className="sr-only">Assistant is typing</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white px-3 pb-3 pt-3 sm:px-7 sm:pb-4 sm:pt-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(input);
            }}
            className="mx-auto max-w-3xl"
          >
            {error && (
              <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {error}
                {error.startsWith("Please sign in") && (
                  <>
                    {" "}
                    <Link href="/login" className="font-semibold underline underline-offset-2">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            )}
            <label htmlFor="chatbot-message" className="sr-only">
              Type your blood donation question
            </label>
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition focus-within:border-crimson-300 focus-within:ring-4 focus-within:ring-crimson-50 sm:p-2.5">
              <textarea
                id="chatbot-message"
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask a question about blood donation..."
                rows={1}
                maxLength={2000}
                disabled={isTyping}
                className="max-h-32 min-h-10 flex-1 resize-none border-0 bg-transparent px-2 py-2.5 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0 disabled:opacity-60 sm:text-[15px]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-crimson-600 text-white shadow-sm transition hover:bg-crimson-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                aria-label="Send message"
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex flex-col items-center justify-between gap-1 px-1 text-center text-[11px] text-slate-400 sm:flex-row sm:text-left">
              <span>Enter to send · Shift + Enter for a new line</span>
              <span>AI responses may be inaccurate · Not medical advice</span>
            </div>
          </form>
        </div>
      </section>

      <ConfirmDialog
        open={isClearDialogOpen}
        onOpenChange={setIsClearDialogOpen}
        title="Clear this conversation?"
        description="This will remove all messages from this chat. This action cannot be undone."
        confirmLabel="Clear chat"
        destructive
        onConfirm={clearConversation}
      />
    </>
  );
}
