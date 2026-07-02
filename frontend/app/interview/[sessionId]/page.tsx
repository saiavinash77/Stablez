"use client";

import "./interview.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";

type TranscriptEntry = {
  role: "ai" | "candidate";
  text: string;
};

type OrbState = "idle" | "speaking" | "listening" | "processing";

export default function VoiceInterviewPage() {
  const router = useRouter();
  const { sessionId } = useParams<{ sessionId: string }>();

  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState<any>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [isComplete, setIsComplete] = useState(false);
  const [questionNum, setQuestionNum] = useState(1);
  const [elapsed, setElapsed] = useState(0);

  // Recording
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Audio playback
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Webcam
  const webcamRef = useRef<HTMLVideoElement>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);

  // Proctoring
  const [tabSwitches, setTabSwitches] = useState(0);
  const [faceOk, setFaceOk] = useState(true);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState("");

  // Transcript scroll
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Timer
  useEffect(() => {
    if (loading || isComplete) return;
    const interval = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(interval);
  }, [loading, isComplete]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  // --- Setup webcam ---
  useEffect(() => {
    const setupWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        webcamStreamRef.current = stream;
        if (webcamRef.current) {
          webcamRef.current.srcObject = stream;
        }
      } catch {
        console.warn("Webcam access denied");
      }
    };
    setupWebcam();
    return () => {
      webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // --- Proctoring: Tab focus detection ---
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !isComplete) {
        setTabSwitches((p) => p + 1);
        setWarningMsg("⚠️ Tab switch detected! Please stay on this page during your interview.");
        setShowWarning(true);
      }
    };
    const handleBlur = () => {
      if (!isComplete) {
        setTabSwitches((p) => p + 1);
        setWarningMsg("⚠️ You switched away from the interview window. Please return and stay focused.");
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

  // --- Proctoring: Copy-paste blocking ---
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      setWarningMsg("⚠️ Copy-paste is not allowed during the interview.");
      setShowWarning(true);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, []);

  // --- Play audio helper ---
  const playAudio = useCallback((base64Audio: string): Promise<void> => {
    return new Promise((resolve) => {
      try {
        const audioData = atob(base64Audio);
        const bytes = new Uint8Array(audioData.length);
        for (let i = 0; i < audioData.length; i++) {
          bytes[i] = audioData.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: "audio/mpeg" });
        const url = URL.createObjectURL(blob);

        // Clean up previous audio if exists
        if (audioRef.current) {
          audioRef.current.pause();
          try {
            URL.revokeObjectURL(audioRef.current.src);
          } catch {}
        }

        const audio = new Audio(url);
        audioRef.current = audio;
        setOrbState("speaking");

        audio.onended = () => {
          setOrbState("idle");
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.onerror = () => {
          setOrbState("idle");
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.play().catch(() => {
          setOrbState("idle");
          resolve();
        });
      } catch {
        setOrbState("idle");
        resolve();
      }
    });
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        try {
          URL.revokeObjectURL(audioRef.current.src);
        } catch {}
        audioRef.current = null;
      }
    };
  }, []);

  // --- Initialize interview ---
  useEffect(() => {
    const init = async () => {
      try {
        const isNew = sessionId === "new";
        const res = await api.startVoiceInterview(
          isNew ? "generalist" : "coding",
          isNew ? undefined : sessionId
        );
        setSession(res.session);
        setTranscript([{ role: "ai", text: res.current_question_text }]);
 
        if (res.current_question_audio) {
          await playAudio(res.current_question_audio);
        }
      } catch (err: any) {
        setError(err.message || "Failed to start interview");
      } finally {
        setLoading(false);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Start recording ---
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

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        handleSubmitAudio(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setOrbState("listening");
    } catch (err) {
      setError("Microphone access denied. Please allow microphone access.");
    }
  };

  // --- Stop recording ---
  const stopRecording = () => {
    if (!isRecording || !mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  // --- Submit audio ---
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

      // Add candidate's answer to transcript
      if (res.transcript_text) {
        setTranscript((prev) => [
          ...prev,
          { role: "candidate", text: res.transcript_text },
        ]);
      }

      if (res.is_complete) {
        setIsComplete(true);
        setOrbState("idle");
        setSession(res.session);
        return;
      }

      // Add next question to transcript
      if (res.next_question_text) {
        setTranscript((prev) => [
          ...prev,
          { role: "ai", text: res.next_question_text! },
        ]);
        setQuestionNum((p) => p + 1);
      }

      setSession(res.session);

      // Play next question audio
      if (res.next_question_audio) {
        await playAudio(res.next_question_audio);
      } else {
        setOrbState("idle");
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit answer");
      setOrbState("idle");
    }
  };

  // --- Loading screen ---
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

  // --- Complete screen ---
  if (isComplete) {
    return (
      <div className="vi-page">
        <div className="vi-complete">
          <div className="vi-complete-icon">🎉</div>
          <h2>Interview Complete!</h2>
          <p>
            Great job! Your responses have been evaluated. View your detailed
            scorecard to see how you did.
          </p>
          <button
            className="vi-complete-btn"
            onClick={() => router.push(`/scorecard/${session?.id || sessionId}`)}
          >
            View Scorecard →
          </button>
        </div>
      </div>
    );
  }

  // --- Main interview UI ---
  return (
    <div className="vi-page">
      {/* Header */}
      <div className="vi-header">
        <div className="vi-header-left">
          <div className="vi-logo-dot" />
          <span className="vi-header-title">Voice Interview</span>
        </div>
        <div className="vi-header-right">
          <span className="vi-timer">{formatTime(elapsed)}</span>
          <span className="vi-question-badge">Q{questionNum}</span>
        </div>
      </div>

      {/* Main */}
      <div className="vi-main">
        {/* AI Orb */}
        <div className="vi-orb-container">
          <div
            className={`vi-orb ${
              orbState === "speaking"
                ? "vi-orb-speaking"
                : orbState === "listening"
                ? "vi-orb-listening"
                : orbState === "processing"
                ? "vi-orb-processing"
                : ""
            }`}
          />
          <div className="vi-orb-label">
            {orbState === "speaking" && "AI is speaking..."}
            {orbState === "listening" && "Listening to you..."}
            {orbState === "processing" && "Processing..."}
            {orbState === "idle" && "Tap the mic to answer"}
          </div>
        </div>

        {/* Transcript */}
        <div className="vi-transcript">
          {transcript.map((entry, idx) => (
            <div key={idx} className="vi-transcript-entry">
              <span
                className={`vi-transcript-label ${
                  entry.role === "ai"
                    ? "vi-transcript-label-ai"
                    : "vi-transcript-label-you"
                }`}
              >
                {entry.role === "ai" ? "AI" : "You"}
              </span>
              <span className="vi-transcript-text">{entry.text}</span>
            </div>
          ))}
          <div ref={transcriptEndRef} />
        </div>

        {/* Error */}
        {error && <div className="vi-error">{error}</div>}

        {/* Mic button */}
        <div className="vi-controls">
          <button
            className={`vi-mic-btn ${isRecording ? "vi-mic-recording" : ""}`}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={orbState === "processing" || orbState === "speaking"}
          >
            {isRecording ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            )}
          </button>
          <span className="vi-mic-label">
            {isRecording
              ? "Tap to stop"
              : orbState === "speaking"
              ? "Wait for AI..."
              : orbState === "processing"
              ? "Processing..."
              : "Tap to speak"}
          </span>
        </div>
      </div>

      {/* Webcam PIP */}
      <div className="vi-webcam-container">
        <video
          ref={webcamRef}
          className="vi-webcam"
          autoPlay
          muted
          playsInline
        />
      </div>

      {/* Proctoring bar */}
      <div className="vi-proctor-bar">
        <div className="vi-proctor-item">
          <div className={`vi-proctor-dot ${tabSwitches > 0 ? "vi-proctor-warn" : ""}`} />
          <span>Tab: {tabSwitches}</span>
        </div>
        <div className="vi-proctor-item">
          <div className={`vi-proctor-dot ${!faceOk ? "vi-proctor-warn" : ""}`} />
          <span>Camera: {faceOk ? "OK" : "⚠"}</span>
        </div>
        <div className="vi-proctor-item">
          <div className="vi-proctor-dot" />
          <span>Clipboard: Blocked</span>
        </div>
      </div>

      {/* Warning modal */}
      {showWarning && (
        <div className="vi-proctor-modal">
          <div className="vi-proctor-modal-card">
            <div className="vi-proctor-modal-icon">⚠️</div>
            <h3 className="vi-proctor-modal-title">Proctoring Alert</h3>
            <p className="vi-proctor-modal-text">{warningMsg}</p>
            <button
              className="vi-proctor-modal-btn"
              onClick={() => setShowWarning(false)}
            >
              I Understand
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
