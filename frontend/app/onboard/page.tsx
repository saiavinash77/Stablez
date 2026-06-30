"use client";

import "./onboard.css";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

type Message = {
  role: "ai" | "candidate";
  content: string;
  timestamp?: string;
};

type Summary = Record<string, any>;

export default function OnboardPage() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);

  // Initialize conversation
  useEffect(() => {
    const init = async () => {
      try {
        const res = await api.startOnboarding();
        setConversationId(res.conversation_id);
        setMessages([{ role: "ai", content: res.ai_message }]);
      } catch (err: any) {
        if (err.message?.includes("Profile already completed")) {
          router.push("/candidate/dashboard");
          return;
        }
        setError(err.message || "Failed to start onboarding");
      } finally {
        setInitializing(false);
      }
    };
    init();
  }, [router]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Focus input after AI responds
  useEffect(() => {
    if (!loading && !isComplete) {
      inputRef.current?.focus();
    }
  }, [loading, isComplete]);

  const handleSend = async () => {
    if (!input.trim() || !conversationId || loading) return;

    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "candidate", content: userMsg }]);
    setLoading(true);
    setError("");

    try {
      const res = await api.sendOnboardingMessage(conversationId, userMsg);
      setMessages((prev) => [
        ...prev,
        { role: "ai", content: res.ai_message },
      ]);
      if (res.is_complete) {
        setIsComplete(true);
        setSummary(res.summary || null);
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleConfirm = async () => {
    if (!conversationId) return;
    setConfirming(true);
    setError("");
    try {
      await api.confirmOnboarding(conversationId);
      router.push("/candidate/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setConfirming(false);
    }
  };

  const handleGoBack = () => {
    setIsComplete(false);
    setSummary(null);
    setMessages((prev) => [
      ...prev,
      { role: "ai", content: "No problem! What would you like to change or add?" },
    ]);
  };

  const handleFileUpload = async (
    file: File | undefined,
    kind: "resume" | "layoff_proof"
  ) => {
    if (!file) return;
    setUploadingFile(kind);
    try {
      await api.uploadDocument(file, kind);
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: `✓ ${kind === "resume" ? "Resume" : "Layoff proof"} uploaded successfully!`,
        },
      ]);
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setUploadingFile(null);
    }
  };

  const handleRestart = async () => {
    setMessages([]);
    setIsComplete(false);
    setSummary(null);
    setConversationId(null);
    setInitializing(true);
    try {
      const res = await api.startOnboarding();
      setConversationId(res.conversation_id);
      setMessages([{ role: "ai", content: res.ai_message }]);
    } catch (err: any) {
      setError(err.message || "Failed to restart");
    } finally {
      setInitializing(false);
    }
  };

  // --- Loading screen ---
  if (initializing) {
    return (
      <div className="onboard-page">
        <div className="onboard-loading">
          <div className="onboard-loading-orb" />
          <p>Setting things up for you...</p>
        </div>
      </div>
    );
  }

  // --- Summary confirmation screen ---
  if (isComplete && summary) {
    return (
      <div className="onboard-page">
        <div className="onboard-container">
          <div className="onboard-header">
            <div className="onboard-logo">
              <div className="onboard-logo-dot" />
              <span>Layoff Rescue</span>
            </div>
          </div>

          <div className="onboard-summary-wrap">
            <div className="onboard-summary-card">
              <h2>Here is your profile summary</h2>
              <p className="onboard-summary-sub">
                Review everything below. If it looks good, confirm to save your
                profile.
              </p>

              {summary.education && summary.education.length > 0 && (
                <div className="onboard-summary-section">
                  <h3>🎓 Education</h3>
                  <ul>
                    {summary.education.map((e: string, i: number) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.experience && summary.experience.length > 0 && (
                <div className="onboard-summary-section">
                  <h3>💼 Experience</h3>
                  <ul>
                    {summary.experience.map((e: string, i: number) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.projects && summary.projects.length > 0 && (
                <div className="onboard-summary-section">
                  <h3>🚀 Projects</h3>
                  <ul>
                    {summary.projects.map((p: string, i: number) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {summary.skills && (
                <div className="onboard-summary-section">
                  <h3>⚡ Skills</h3>
                  {summary.skills.strong?.length > 0 && (
                    <div className="onboard-skill-group">
                      <span className="onboard-skill-label onboard-skill-strong">
                        Strong
                      </span>
                      <div className="onboard-skill-tags">
                        {summary.skills.strong.map((s: string, i: number) => (
                          <span key={i} className="onboard-tag onboard-tag-strong">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {summary.skills.mid?.length > 0 && (
                    <div className="onboard-skill-group">
                      <span className="onboard-skill-label onboard-skill-mid">
                        Mid-level
                      </span>
                      <div className="onboard-skill-tags">
                        {summary.skills.mid.map((s: string, i: number) => (
                          <span key={i} className="onboard-tag onboard-tag-mid">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {summary.skills.to_improve?.length > 0 && (
                    <div className="onboard-skill-group">
                      <span className="onboard-skill-label onboard-skill-weak">
                        To improve
                      </span>
                      <div className="onboard-skill-tags">
                        {summary.skills.to_improve.map(
                          (s: string, i: number) => (
                            <span
                              key={i}
                              className="onboard-tag onboard-tag-weak"
                            >
                              {s}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {summary.situation && (
                <div className="onboard-summary-section">
                  <h3>📋 Current Situation</h3>
                  <p>{summary.situation}</p>
                </div>
              )}

              {summary.looking_for && (
                <div className="onboard-summary-section">
                  <h3>🎯 Looking For</h3>
                  <p>{summary.looking_for}</p>
                </div>
              )}

              {summary.links && (
                <div className="onboard-summary-section">
                  <h3>🔗 Links</h3>
                  <ul>
                    {Object.entries(summary.links).map(([key, val]) => (
                      <li key={key}>
                        <strong>{key}:</strong>{" "}
                        <a
                          href={val as string}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="onboard-link"
                        >
                          {val as string}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Optional file uploads */}
              <div className="onboard-summary-section">
                <h3>📎 Documents (Optional)</h3>
                <p className="onboard-summary-sub">
                  You can upload these now or later from your dashboard.
                </p>
                <div className="onboard-upload-row">
                  <label className="onboard-upload-btn">
                    {uploadingFile === "resume" ? "Uploading..." : "Upload Resume"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], "resume")
                      }
                      disabled={uploadingFile !== null}
                      hidden
                    />
                  </label>
                  <label className="onboard-upload-btn">
                    {uploadingFile === "layoff_proof"
                      ? "Uploading..."
                      : "Upload Layoff Proof"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], "layoff_proof")
                      }
                      disabled={uploadingFile !== null}
                      hidden
                    />
                  </label>
                </div>
              </div>

              {error && <div className="onboard-error">{error}</div>}

              <div className="onboard-summary-actions">
                <button
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="onboard-btn-primary"
                >
                  {confirming ? "Saving..." : "Confirm & Continue →"}
                </button>
                <button onClick={handleGoBack} className="onboard-btn-secondary">
                  Go Back & Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Chat screen ---
  return (
    <div className="onboard-page">
      <div className="onboard-container">
        {/* Header */}
        <div className="onboard-header">
          <div className="onboard-logo">
            <div className="onboard-logo-dot" />
            <span>Layoff Rescue</span>
          </div>
          <div className="onboard-header-label">Onboarding</div>
        </div>

        {/* Messages */}
        <div className="onboard-messages">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`onboard-msg ${
                msg.role === "ai" ? "onboard-msg-ai" : "onboard-msg-user"
              }`}
            >
              {msg.role === "ai" && (
                <div className="onboard-msg-avatar">
                  <div className="onboard-msg-avatar-dot" />
                </div>
              )}
              <div
                className={`onboard-msg-bubble ${
                  msg.role === "ai"
                    ? "onboard-msg-bubble-ai"
                    : "onboard-msg-bubble-user"
                }`}
              >
                {msg.content.split("\n").map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          ))}

          {loading && (
            <div className="onboard-msg onboard-msg-ai">
              <div className="onboard-msg-avatar">
                <div className="onboard-msg-avatar-dot" />
              </div>
              <div className="onboard-msg-bubble onboard-msg-bubble-ai">
                <div className="onboard-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        {!isComplete && (
          <div className="onboard-input-area">
            {error && <div className="onboard-error">{error}</div>}
            <div className="onboard-input-wrap">
              <textarea
                ref={inputRef}
                className="onboard-input"
                placeholder="Type your response..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                rows={1}
              />
              <button
                className="onboard-send-btn"
                onClick={handleSend}
                disabled={loading || !input.trim()}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
            <div className="onboard-input-actions">
              <button onClick={() => router.push("/")} className="onboard-action-link">
                Exit
              </button>
              <button onClick={handleRestart} className="onboard-action-link">
                Restart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
