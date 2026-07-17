"use client";

import "./interview.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { cn, formatDuration } from "@/lib/utils";
import {
  Mic,
  Square,
  Eye,
  ClipboardX,
  ShieldCheck,
  Pause,
  AlertTriangle,
  Volume2,
  VolumeX,
  ArrowRight,
  RotateCcw,
  HelpCircle,
  SkipForward,
  Timer,
  Sparkles,
  Waves,
} from "lucide-react";

type TranscriptEntry = {
  role: "ai" | "candidate";
  text: string;
};

type OrbState = "idle" | "speaking" | "listening" | "processing";

export default function VoiceInterviewPage() {
  const router = useRouter();
  const { sessionId } = useParams<{ sessionId: string }>();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState<any>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [isComplete, setIsComplete] = useState(false);
  const [questionNum, setQuestionNum] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const [responseTimeLeft, setResponseTimeLeft] = useState<number | null>(null);
  const [showBreakModal, setShowBreakModal] = useState(false);
  const [textAnswer, setTextAnswer] = useState("");

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const webcamRef = useRef<HTMLVideoElement>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const responseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Proctoring
  const [tabSwitches, setTabSwitches] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState("");

  // Timer
  useEffect(() => {
    if (loading || isComplete) return;
    const interval = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(interval);
  }, [loading, isComplete]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // Webcam & Mic
  const [webcamError, setWebcamError] = useState(false);
  const [webcamEnabled, setWebcamEnabled] = useState(false);
  const [micError, setMicError] = useState(false);

  const requestWebcamAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      webcamStreamRef.current = stream;
      if (webcamRef.current) webcamRef.current.srcObject = stream;
      setWebcamError(false);
      setWebcamEnabled(true);
    } catch (err) {
      console.warn("Webcam access denied", err);
      setWebcamError(true);
    }
  };

  const requestMicAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicError(false);
      // Clean up stream since startRecording will request again
      stream.getTracks().forEach(t => t.stop());
    } catch (err) {
      console.warn("Mic access denied", err);
      setMicError(true);
    }
  };

  // Cleanup webcam on unmount
  useEffect(() => {
    return () => webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  // Proctoring: Tab detection
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !isComplete) {
        setTabSwitches((p) => p + 1);
        setWarningMsg("Tab switch detected. Please stay focused on your interview.");
        setShowWarning(true);
      }
    };
    const handleBlur = () => {
      if (!isComplete) {
        setTabSwitches((p) => p + 1);
        setWarningMsg("Window blur detected. Please remain in the interview.");
        setShowWarning(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isComplete]);

  // Clipboard block
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      setWarningMsg("Copy-paste is disabled during the interview.");
      setShowWarning(true);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);

  // Response countdown timer (60s per question)
  useEffect(() => {
    if (orbState === "listening" && !isRecording) {
      setResponseTimeLeft(60);
      responseTimerRef.current = setInterval(() => {
        setResponseTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            if (responseTimerRef.current) clearInterval(responseTimerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (orbState !== "listening") {
      if (responseTimerRef.current) clearInterval(responseTimerRef.current);
      setResponseTimeLeft(null);
    }
    return () => {
      if (responseTimerRef.current) clearInterval(responseTimerRef.current);
    };
  }, [orbState, isRecording]);

  // Audio playback
  const playAudio = useCallback(
    (base64Audio: string): Promise<void> => {
      return new Promise((resolve) => {
        if (isMuted) { resolve(); return; }
        try {
          const audioData = atob(base64Audio);
          const bytes = new Uint8Array(audioData.length);
          for (let i = 0; i < audioData.length; i++) bytes[i] = audioData.charCodeAt(i);
          const blob = new Blob([bytes], { type: "audio/mpeg" });
          const url = URL.createObjectURL(blob);
          if (audioRef.current) {
            audioRef.current.pause();
            try { URL.revokeObjectURL(audioRef.current.src); } catch {}
          }
          const audio = new Audio(url);
          audioRef.current = audio;
          setOrbState("speaking");
          audio.onended = () => { setOrbState("idle"); URL.revokeObjectURL(url); resolve(); };
          audio.onerror = () => { setOrbState("idle"); URL.revokeObjectURL(url); resolve(); };
          audio.play().catch(() => { setOrbState("idle"); resolve(); });
        } catch {
          setOrbState("idle");
          resolve();
        }
      });
    },
    [isMuted]
  );

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        try { URL.revokeObjectURL(audioRef.current.src); } catch {}
        audioRef.current = null;
      }
    };
  }, []);

  // Initialize interview
  useEffect(() => {
    const init = async () => {
      try {
        const isNew = sessionId === "new";
        const res = await api.startVoiceInterview(
          isNew ? "generalist" : "coding",
          isNew ? undefined : sessionId
        );
        setSession(res.session);
        setCurrentQuestion(res.current_question_text);
        setTranscript([{ role: "ai", text: res.current_question_text }]);
        if (res.current_question_audio) await playAudio(res.current_question_audio);
      } catch (err: any) {
        setError(err.message || "Failed to start interview");
      } finally {
        setLoading(false);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recording
  const startRecording = async () => {
    if (isRecording || orbState === "processing" || orbState === "speaking") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm",
      });
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        handleSubmitAudio(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setOrbState("listening");
      setMicError(false);
    } catch {
      setError("Microphone access denied. Please allow microphone access.");
      setMicError(true);
    }
  };

  const stopRecording = () => {
    if (!isRecording || !mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  // Submit audio
  const handleSubmitAudio = async (blob: Blob) => {
    if (!session?.id) return;
    setOrbState("processing");
    setError("");
    try {
      const res = await api.submitVoiceAnswer(session.id, blob);
      if (res.error) {
        setError(res.error);
        setOrbState("idle");
        return;
      }
      if (res.transcript_text) {
        setTranscript((prev) => [...prev, { role: "candidate", text: res.transcript_text }]);
      }
      if (res.is_complete) {
        setIsComplete(true);
        setOrbState("idle");
        setSession(res.session);
        return;
      }
      if (res.next_question_text) {
        setTranscript((prev) => [...prev, { role: "ai", text: res.next_question_text! }]);
        setCurrentQuestion(res.next_question_text);
        setQuestionNum((p) => p + 1);
      }
      setSession(res.session);
      if (res.next_question_audio) await playAudio(res.next_question_audio);
      else setOrbState("idle");
    } catch (err: any) {
      setError(err.message || "Failed to submit answer");
      setOrbState("idle");
    }
  };

  // Submit text answer fallback
  const handleSubmitTextAnswer = async () => {
    if (!session?.id || !textAnswer.trim()) return;
    setOrbState("processing");
    setError("");
    try {
      const res = await api.submitVoiceAnswer(session.id, textAnswer);
      if (res.error) {
        setError(res.error);
        setOrbState("idle");
        return;
      }
      if (res.transcript_text) {
        setTranscript((prev) => [...prev, { role: "candidate", text: res.transcript_text }]);
      }
      setTextAnswer("");
      if (res.is_complete) {
        setIsComplete(true);
        setOrbState("idle");
        setSession(res.session);
        return;
      }
      if (res.next_question_text) {
        setTranscript((prev) => [...prev, { role: "ai", text: res.next_question_text! }]);
        setCurrentQuestion(res.next_question_text);
        setQuestionNum((p) => p + 1);
      }
      setSession(res.session);
      if (res.next_question_audio) await playAudio(res.next_question_audio);
      else setOrbState("idle");
    } catch (err: any) {
      setError(err.message || "Failed to submit answer");
      setOrbState("idle");
    }
  };

  // Finish interview early
  const handleFinish = async () => {
    console.log("[DEBUG] handleFinish clicked, session:", session);
    if (!session?.id) {
      console.log("[DEBUG] No session.id");
      return;
    }
    try {
      console.log("[DEBUG] Calling api.finishInterviewEarly for", session.id);
      const result = await api.finishInterviewEarly(session.id);
      console.log("[DEBUG] finishInterviewEarly result:", result);
      setSession(result.session);
      setIsComplete(true);
      setOrbState("idle");
      setError("");
    } catch (err: any) {
      console.error("[DEBUG] finishInterviewEarly error:", err);
      setError(err.message || "Failed to finish interview");
    }
  };

  if (loading) {
    return (
      <div className="vi-page">
        <div className="vi-loading">
          <div className="vi-loading-orb" />
          <p>Preparing your interview...</p>
        </div>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="vi-page">
        <div className="vi-complete">
          <div className="vi-complete-icon">
            <ShieldCheck className="w-16 h-16 text-[var(--accent)]" />
          </div>
          <h2 className="text-2xl font-bold">Interview Complete!</h2>
          <p className="text-[var(--text-secondary)] max-w-md">
            Great job! Your responses have been evaluated by our AI. View your detailed scorecard to see how you performed.
          </p>
          <div className="flex items-center gap-3 mt-4">
            <button
              className="btn-primary"
              onClick={() => router.push(`/scorecard/${session?.id || sessionId}`)}
            >
              View Scorecard
              <ArrowRight className="w-4 h-4" />
            </button>
            <button className="btn-secondary" onClick={() => window.location.reload()}>
              <RotateCcw className="w-4 h-4" />
              Retake
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vi-page">
      {/* Header */}
      <div className="vi-header">
        <div className="vi-header-left">
          <div className="vi-logo-dot" />
          <span className="vi-header-title">Voice Interview</span>
        </div>
        <div className="vi-header-right">
          <button
            onClick={handleFinish}
            className="px-4 py-2 rounded-lg bg-[var(--danger-bg)] text-[var(--danger)] text-xs font-medium hover:opacity-80 transition-opacity"
          >
            Finish Interview
          </button>
          {/* Response Timer */}
          {responseTimeLeft !== null && !isRecording && (
            <div className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border",
              responseTimeLeft <= 10
                ? "bg-[var(--danger-bg)] border-[var(--danger)]/20 text-[var(--danger)]"
                : "bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--text-secondary)]"
            )}>
              <Timer className="w-3.5 h-3.5" />
              {responseTimeLeft}s
            </div>
          )}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[var(--text-tertiary)]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--text-secondary)]" />
            )}
          </button>
          <span className="vi-timer">{formatDuration(elapsed)}</span>
          <span className="vi-question-badge">Q{questionNum}</span>
        </div>
      </div>

      {/* Main */}
      <div className="vi-main">
        {/* Question Card - Prominent */}
        {currentQuestion && (
          <div className="w-full max-w-2xl mx-auto mb-4 animate-fade-in">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--accent)]/20 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-[var(--bg-base)] p-6">
              {/* Glow effect */}
              <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full opacity-10" style={{ background: "radial-gradient(circle, var(--accent), transparent)" }} />
              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-full bg-[var(--accent)]/15 flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                  </div>
                  <span className="text-xs font-semibold text-[var(--accent)]">Question {questionNum}</span>
                </div>
                <p className="text-base sm:text-lg text-[var(--text-primary)] leading-relaxed font-medium">
                  {currentQuestion}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Immersive Orb */}
        <div className="vi-orb-container">
          <div className="relative">
            {/* Outer ring animations */}
            <div className={cn(
              "absolute inset-0 rounded-full transition-all duration-500",
              orbState === "speaking" && "animate-ping opacity-20 bg-[var(--accent)]",
              orbState === "listening" && "animate-pulse opacity-30 bg-[var(--success)]",
              orbState === "processing" && "animate-spin opacity-20 border-2 border-dashed border-[var(--accent)]",
            )} style={{ width: "200%", height: "200%", top: "-50%", left: "-50%" }} />
            
            <div
              className={cn("vi-orb", {
                "vi-orb-speaking": orbState === "speaking",
                "vi-orb-listening": orbState === "listening",
                "vi-orb-processing": orbState === "processing",
              })}
            />
          </div>
          <div className="vi-orb-label">
            {orbState === "speaking" && (
              <span className="flex items-center gap-2">
                <Waves className="w-4 h-4 text-[var(--accent)] animate-pulse" />
                AI is speaking...
              </span>
            )}
            {orbState === "listening" && (
              <span className="flex items-center gap-2">
                <div className="flex gap-0.5">
                  <div className="w-1 h-3 bg-[var(--success)] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-1 h-4 bg-[var(--success)] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-1 h-2 bg-[var(--success)] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
                Listening to you...
              </span>
            )}
            {orbState === "processing" && "Evaluating your answer..."}
            {orbState === "idle" && "Tap the mic to answer"}
          </div>
        </div>

        {/* Transcript - Chat Bubble Style */}
        <div className="vi-transcript">
          {transcript.map((entry, idx) => (
            <div
              key={idx}
              className={cn(
                "flex gap-3 mb-3 animate-fade-in",
                entry.role === "candidate" && "flex-row-reverse"
              )}
            >
              {/* Avatar */}
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                entry.role === "ai"
                  ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "bg-[var(--success)]/15 text-[var(--success)]"
              )}>
                {entry.role === "ai" ? "AI" : "You"}
              </div>
              <div
                className={cn(
                  "max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                  entry.role === "ai"
                    ? "bg-[var(--bg-surface-raised)] text-[var(--text-primary)] rounded-tl-md border border-[var(--border-subtle)]"
                    : "bg-[var(--accent)]/10 text-[var(--text-primary)] border border-[var(--accent)]/20 rounded-tr-md"
                )}
              >
                {entry.text}
              </div>
            </div>
          ))}
          <div ref={transcriptEndRef} />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-[var(--danger-bg)] border border-[var(--danger)]/20 rounded-xl text-sm text-[var(--danger)] max-w-md mx-auto">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Controls */}
        <div className="vi-controls space-y-4">
          <div className="flex items-center gap-4">
            {/* Emergency Exit */}
            <button
              onClick={() => setShowBreakModal(true)}
              className="p-3 rounded-full border border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-secondary)] transition-all"
              title="I need a break"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            {/* Main Mic Button */}
            <button
              className={cn("vi-mic-btn", isRecording && "vi-mic-recording")}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={orbState === "processing" || orbState === "speaking"}
            >
              {isRecording ? (
                <Square className="w-6 h-6" fill="currentColor" />
              ) : (
                <Mic className="w-7 h-7" />
              )}
            </button>

            {/* Skip / Repeat */}
            <button
              className="p-3 rounded-full border border-[var(--border-subtle)] text-[var(--text-tertiary)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-secondary)] transition-all"
              title="Skip question"
              disabled={orbState === "processing" || orbState === "speaking"}
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Text Answer Fallback */}
          <div className="flex gap-2 w-full max-w-2xl mx-auto">
            <input
              type="text"
              placeholder="Type your answer here..."
              className="flex-1 px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmitTextAnswer()}
              disabled={orbState === "processing" || orbState === "speaking"}
            />
            <button
              className="px-6 py-3 rounded-xl bg-[var(--accent)] text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              onClick={handleSubmitTextAnswer}
              disabled={!textAnswer.trim() || orbState === "processing" || orbState === "speaking"}
            >
              Send
            </button>
          </div>

          <span className="vi-mic-label">
            {isRecording
              ? "Tap to stop"
              : orbState === "speaking"
              ? "Wait for AI..."
              : orbState === "processing"
              ? "Processing..."
              : "Tap to speak or type your answer"}
          </span>
        </div>
      </div>

      {/* Webcam PIP */}
      <div className="vi-webcam-container">
        {webcamEnabled ? (
          <video ref={webcamRef} className="vi-webcam" autoPlay muted playsInline />
        ) : (
          <div className="vi-webcam flex flex-col items-center justify-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <Eye className="w-6 h-6 text-[var(--text-tertiary)]" />
            <button
              onClick={requestWebcamAccess}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-xs hover:opacity-90"
            >
              Grant Camera Access
            </button>
            {webcamError && (
              <p className="text-[10px] text-[var(--warning)]">Camera access denied</p>
            )}
          </div>
        )}
      </div>

      {/* Floating Proctor Status - Top Right */}
      <div className="fixed top-20 right-4 z-30 flex flex-col gap-2">
        <div
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium backdrop-blur-md border",
            tabSwitches > 0
              ? "bg-[var(--danger-bg)] border-[var(--danger)]/20 text-[var(--danger)]"
              : "bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--text-tertiary)]"
          )}
        >
          <Eye className="w-3 h-3" />
          Tab: {tabSwitches}
        </div>
        <button
          onClick={requestWebcamAccess}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium backdrop-blur-md border cursor-pointer hover:opacity-90 transition-opacity",
            webcamError
              ? "bg-[var(--warning-bg)] border-[var(--warning)]/20 text-[var(--warning)]"
              : webcamEnabled
              ? "bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--success)]"
              : "bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--text-tertiary)]"
          )}
        >
          {webcamError ? <AlertTriangle className="w-3 h-3" /> : webcamEnabled ? <ShieldCheck className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          {webcamError ? "Camera Access Required" : webcamEnabled ? "Camera" : "Click to enable camera"}
        </button>
        <button
          onClick={requestMicAccess}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-medium backdrop-blur-md border cursor-pointer hover:opacity-90 transition-opacity",
            micError
              ? "bg-[var(--warning-bg)] border-[var(--warning)]/20 text-[var(--warning)]"
              : "bg-[var(--bg-surface)]/80 border-[var(--border-subtle)] text-[var(--success)]"
          )}
        >
          {micError ? <AlertTriangle className="w-3 h-3" /> : <ClipboardX className="w-3 h-3" />}
          {micError ? "Mic Access Required" : "Clipboard"}
        </button>
      </div>

      {/* Proctor Warning Modal */}
      {showWarning && (
        <div className="vi-proctor-modal">
          <div className="vi-proctor-modal-card">
            <AlertTriangle className="w-12 h-12 text-[var(--danger)] mx-auto mb-3" />
            <h3 className="vi-proctor-modal-title">Proctoring Alert</h3>
            <p className="vi-proctor-modal-text">{warningMsg}</p>
            <button className="vi-proctor-modal-btn" onClick={() => setShowWarning(false)}>
              I Understand
            </button>
          </div>
        </div>
      )}

      {/* Break Modal */}
      {showBreakModal && (
        <div className="vi-proctor-modal">
          <div className="vi-proctor-modal-card">
            <HelpCircle className="w-12 h-12 text-[var(--accent)] mx-auto mb-3" />
            <h3 className="vi-proctor-modal-title">Need a break?</h3>
            <p className="vi-proctor-modal-text">
              The interview will pause. You can resume whenever you're ready. This won't penalize your score.
            </p>
            <div className="flex gap-3 mt-4 justify-center">
              <button className="btn-primary text-sm" onClick={() => setShowBreakModal(false)}>
                Resume Interview
              </button>
              <button className="btn-secondary text-sm" onClick={() => {
                setShowBreakModal(false);
                // Pause logic - just stop recording if active
                if (isRecording) stopRecording();
              }}>
                Take a Break
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}