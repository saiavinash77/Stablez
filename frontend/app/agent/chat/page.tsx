"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import type { UpskillingRecommendation } from "@/types";

type LocalMessage = {
  role: "agent" | "candidate";
  content: string;
  timestamp?: string;
};

// Map API agent message roles to local display roles
const mapAgentMessageRole = (apiRole: "user" | "assistant"): "agent" | "candidate" => {
  if (apiRole === "user") return "candidate";
  return "agent";
};

export default function AgentChatPage() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [conversation, setConversation] = useState<any>(null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const [recommendations, setRecommendations] = useState<UpskillingRecommendation[]>([]);

  // Helper function to convert API messages to local
  const convertApiMessages = (apiMessages: any[]): LocalMessage[] => {
    return apiMessages.map((msg) => ({
      role: mapAgentMessageRole(msg.role),
      content: msg.content,
      timestamp: msg.timestamp
    }));
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [convRes, recRes] = await Promise.all([
          api.getAgentConversation(),
          api.getRecommendations().catch(() => ({ recommendations: [] })),
        ]);
        setConversation(convRes);
        setMessages(convertApiMessages(convRes.messages || []));
        setRecommendations(recRes.recommendations || []);
      } catch (err: any) {
        if (err.message?.includes("401")) { router.push("/login"); return; }
        setError(err.message || "Failed to load conversation");
      } finally {
        setInitializing(false);
      }
    };
    init();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!loading) inputRef.current?.focus();
  }, [loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "candidate", content: userMsg, timestamp: new Date().toISOString() }]);
    setLoading(true);
    setError("");
    try {
      const res = await api.sendAgentMessage(userMsg);
      setMessages(convertApiMessages(res.messages || []));
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  if (initializing) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-[var(--text-secondary)]">Loading your AI career coach...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-0px)]">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-[var(--border-subtle)] shrink-0">
        <Link href="/candidate/dashboard" className="btn-ghost text-xs">
          <ArrowLeft className="w-3.5 h-3.5" />
          Dashboard
        </Link>
        <div>
          <h1 className="text-sm font-bold text-[var(--text-primary)]">AI Career Coach</h1>
          <p className="text-[11px] text-[var(--text-tertiary)]">Personalized guidance for your next role</p>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-4 flex flex-col overflow-hidden">
        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="mb-4 surface-card p-4 shrink-0">
            <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              Upskilling Recommendations
            </h3>
            <div className="flex flex-wrap gap-2">
              {recommendations.map((r: any, i: number) => (
                <span
                  key={i}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-medium border",
                    r.priority === "high"
                      ? "bg-[var(--danger-bg)] border-[var(--danger)]/20 text-[var(--danger)]"
                      : "bg-[var(--warning-bg)] border-[var(--warning)]/20 text-[var(--warning)]"
                  )}
                >
                  {r.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
          {messages.map((msg, idx) => (
            <div key={idx} className={cn("flex", msg.role === "candidate" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                  msg.role === "candidate"
                    ? "bg-[var(--accent)] text-black rounded-br-md font-medium"
                    : "bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-bl-md"
                )}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] px-4 py-3 rounded-2xl bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] rounded-bl-md">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 bg-[var(--text-tertiary)] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-[var(--text-tertiary)] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-[var(--text-tertiary)] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-3 bg-[var(--danger-bg)] border border-[var(--danger)]/20 text-[var(--danger)] px-4 py-2.5 rounded-xl text-sm shrink-0">
            {error}
          </div>
        )}

        {/* Input */}
        <div className="shrink-0 surface-card p-3 flex items-end gap-3">
          <textarea
            ref={inputRef}
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-tertiary)] resize-none outline-none max-h-32"
            placeholder="Ask your career coach anything..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="btn-primary text-sm px-4 py-2"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
