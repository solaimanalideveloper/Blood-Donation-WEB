"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "../hooks/useAuth";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ChatbotMessage {
  id: string;
  text: string;
  role: "user" | "assistant";
  timestamp: Date;
}

export function Chatbot() {
  const { isAuthenticated, user, role } = useAuth();
  const router = useRouter();

  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Send message to chatbot API
  const sendMessage = async (text: string) => {
    if (!text.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    const newMessage: ChatbotMessage = {
      id: Date.now().toString(),
      text,
      role: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    try {
      const res = await fetch("/api/v1/chatbot/message", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to get chatbot response");
      }

      const result = await res.json();
      const botResponse: { response: string } = result.data;

      const assistantMessage: ChatbotMessage = {
        id: Date.now().toString() + "-1",
        text: botResponse.response,
        role: "assistant",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      setError(err.message || "Failed to connect to chatbot. Please try again.");

      // Add error message
      const errorMessage: ChatbotMessage = {
        id: Date.now().toString() + "-2",
        text: "Sorry, I'm having trouble responding right now. Please try again later.",
        role: "assistant",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle keypress (Enter to send)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [input]);

  // Auto-scroll to bottom
  useEffect(() => {
    const scrollBottom = () => {
      chatRef.current?.scrollTo({
        top: chatRef.current.scrollHeight,
        behavior: "smooth",
      });
    };

    // Run after render
    requestAnimationFrame(scrollBottom);

    // Also listen for message additions
    const observer = new MutationObserver(scrollBottom);
    if (chatRef.current) {
      observer.observe(chatRef.current, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, [messages]);

  // Clear error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Welcome message on first render (if no messages)
  useEffect(() => {
    if (messages.length === 0) {
      const welcomeMessage: ChatbotMessage = {
        id: "welcome",
        text:
          "Hello! I'm the Blood Donation Assistant. I can help you with:\n\n• Donor eligibility criteria\n• The donation process\n• Blood group information\n• Finding donors by location\n\nHow can I help you today?",
        role: "assistant",
        timestamp: new Date(),
      };

      setMessages([welcomeMessage]);
    }
  }, [messages.length]);

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 sm:w-full sm:max-w-sm border-2 border-crimson-600 rounded-2xl bg-white shadow-2xl overflow-hidden" style={{ maxHeight: "500px", height: "calc(100vh - 120px)" }}>
      {/* Chat Header */}
      <div className="bg-crimson-600 p-4 flex items-center justify-between border-b border-border/50">
        <h3 className="text-xl font-bold text-white">Blood Donation Assistant</h3>
        <Button
          size="icon"
          className="p-1 rounded-md hover:bg-crimson-50 transition-colors text-crimson-200"
          aria-label="Close chat"
          onClick={() => setMessages([])}
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="18" y1="6" x2="6" y2="6"></line>
            <line x1="18" y1="18" x2="6" y2="18"></line>
          </svg>
        </Button>
      </div>

      {/* Messages Area */}
      <div
        ref={chatRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-crimson-500"
        style={{ maxHeight: "400px" }}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "max-w-xs px-3 py-2 rounded-lg border/50",
              msg.role === "user"
                ? "ml-auto text-right crimson-600 bg-crimson-50"
                : "mr-auto text-left bg-white/90"
            )}
          >
            <p className="font-medium text-sm">{msg.text}</p>
            <p className="text-xs text-slate-500 opacity-80">
              {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        ))}

        {/* Loading state */}
        {submitting && (
          <div className="max-w-xs px-3 py-2 rounded-lg border/50 bg-white/90 ml-auto text-right">
            <p className="font-medium text-sm crimson-600">Assistant is typing...</p>
            <div className="mt-2 h-2 w-12 bg-crimson-200 rounded-full mx-auto animate-bounce">
              <div className="h-2 w-2 bg-crimson-600 rounded-full" style={{ animationDelay: "0s" }}></div>
              <div className="h-2 w-2 bg-crimson-600 rounded-full" style={{ animationDelay: "0.1s" }}></div>
              <div className="h-2 w-2 bg-crimson-600 rounded-full" style={{ animationDelay: "0.2s" }}></div>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="max-w-xs px-3 py-2 rounded-lg border border-crimson-200 bg-crimson-50 text-crimson-600">
            <p className="font-medium text-sm">{error}</p>
          </div>
        )}

        {/* Medical Disclaimer */}
        <div className="mt-3 p-3 bg-crimson-50 rounded border border-border/50 text-crimson-600 text-xs">
          <p className="mb-0">
            <strong>Important:</strong> This AI chatbot provides general information
            about blood donation only and does not constitute medical advice.
            Always consult with healthcare professionals and blood donation
            centers for eligibility screening, medical questions, and donation
            decisions. Do not disregard professional medical advice or delay
            seeking it because of something you read in this chat.
          </p>
        </div>

        {/* No messages placeholder */}
        {messages.length === 0 && !submitting && !error && (
          <p className="text-slate-500 text-center py-8 opacity-50">
            Start a conversation above
          </p>
        )}
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-border/50 bg-white/90">
        <form
          className="flex gap-2 max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) {
              sendMessage(input);
            }
          }}
        >
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            disabled={submitting}
            className="flex-1 rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus-ring-offset-2"
            aria-label="Message input"
          />
          <Button
            type="submit"
            disabled={!input.trim() || submitting}
            className="bg-crimson-600 text-white px-4 py-2 text-sm rounded-md hover:bg-crimson-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crimson-500 focus-visible:ring-offset-2"
          >
            {submitting ? "Sending..." : "Send"}
          </Button>
        </form>
      </div>
    </div>
  );
}