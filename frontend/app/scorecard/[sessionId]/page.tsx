"use client";

import "./scorecard.css";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";

export default function ScorecardPage() {
  const params = useParams();
  const sessionId = params?.sessionId as string;
  const [scorecard, setScorecard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    api.getScorecard(sessionId)
      .then(setScorecard)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="sc-page flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading scorecard...</p>
        </div>
      </div>
    );
  }

  if (!scorecard) {
    return (
      <div className="sc-page flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg font-semibold mb-4">Scorecard not found</p>
          <Link href="/candidate/dashboard" className="sc-back-link">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Calculate interview duration
  const getDuration = () => {
    if (!scorecard.created_at || !scorecard.completed_at) return "N/A";
    const start = new Date(scorecard.created_at);
    const end = new Date(scorecard.completed_at);
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) return "N/A";
    
    const minutes = Math.floor(diffMs / 60000);
    const seconds = Math.floor((diffMs % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const getQuestionCount = () => {
    return scorecard.transcript?.filter((t: any) => t.role === "candidate").length || 0;
  };

  const radarData = [
    { subject: "Accuracy", score: scorecard.scores?.accuracy || 0, fullMark: 5 },
    { subject: "Clarity", score: scorecard.scores?.clarity || 0, fullMark: 5 },
    { subject: "Problem Solving", score: scorecard.scores?.problem_solving || 0, fullMark: 5 },
  ];

  // Helper to format ISO timestamp
  const formatTime = (isoString?: string) => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return "";
    }
  };

  return (
    <div className="sc-page">
      <div className="sc-container">
        <Link href="/candidate/dashboard" className="sc-back-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back to Dashboard
        </Link>

        <div className="sc-card">
          {/* Header */}
          <div className="sc-header">
            <h1 className="sc-title">Interview Scorecard</h1>
            <p className="sc-subtitle">Comprehensive breakdown and performance feedback.</p>
          </div>

          {/* Score Badge */}
          <div className="sc-score-wrap">
            <div className="sc-score-circle">
              <span className="sc-score-num">{scorecard.overall_score || scorecard.scores?.overall || 0}</span>
              <span className="sc-score-denom">out of {scorecard.max_score || 20}</span>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="sc-meta-grid mb-8">
            <div className="sc-meta-card">
              <div className="sc-meta-value">{scorecard.type ? scorecard.type.toUpperCase() : "VOICE"}</div>
              <div className="sc-meta-label">Interview Type</div>
            </div>
            <div className="sc-meta-card">
              <div className="sc-meta-value">{getDuration()}</div>
              <div className="sc-meta-label">Duration</div>
            </div>
            <div className="sc-meta-card">
              <div className="sc-meta-value">{getQuestionCount()}</div>
              <div className="sc-meta-label">Questions Answered</div>
            </div>
          </div>

          {/* Radar Chart */}
          <div className="sc-chart-container mb-8">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="rgba(255, 255, 255, 0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "rgba(255, 255, 255, 0.7)", fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: "rgba(255, 255, 255, 0.4)", fontSize: 10 }} />
                <Radar name="Score" dataKey="score" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Strengths */}
          <div className="sc-section">
            <h2 className="sc-section-title">
              <span className="text-green-500">✔</span> Strengths
            </h2>
            {scorecard.strengths && scorecard.strengths.length > 0 ? (
              <div className="sc-tags">
                {scorecard.strengths.map((s: string, i: number) => (
                  <span key={i} className="sc-tag sc-tag-strength">{s}</span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No highlights noted.</p>
            )}
          </div>

          {/* Areas for Improvement */}
          <div className="sc-section">
            <h2 className="sc-section-title">
              <span className="text-amber-500">⚠</span> Areas to Improve
            </h2>
            {scorecard.weaknesses && scorecard.weaknesses.length > 0 ? (
              <div className="sc-tags">
                {scorecard.weaknesses.map((w: string, i: number) => (
                  <span key={i} className="sc-tag sc-tag-weakness">{w}</span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No critical areas identified.</p>
            )}
          </div>

          {/* Recommended Role Fit */}
          {scorecard.recommended_role_fit && (
            <div className="sc-section">
              <div className="sc-fit-banner">
                <span className="sc-fit-icon">🎯</span>
                <div className="sc-fit-details">
                  <div className="sc-fit-label">Recommended Role Fit</div>
                  <div className="sc-fit-value">{scorecard.recommended_role_fit}</div>
                </div>
              </div>
            </div>
          )}

          {/* Next Steps / Suggested Improvements */}
          {scorecard.suggested_improvements && scorecard.suggested_improvements.length > 0 && (
            <div className="sc-section">
              <h2 className="sc-section-title">🚀 Actionable Next Steps</h2>
              <ul className="sc-list">
                {scorecard.suggested_improvements.map((s: string, i: number) => (
                  <li key={i} className="sc-list-item">
                    <span className="sc-list-bullet">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Transcript Section */}
          <div className="sc-section">
            <h2 className="sc-section-title">📝 Interview Transcript</h2>
            {scorecard.transcript && scorecard.transcript.length > 0 ? (
              <div className="sc-transcript-list">
                {scorecard.transcript.map((t: any, i: number) => (
                  <div
                    key={i}
                    className={`sc-transcript-card ${
                      t.role === "ai" ? "sc-transcript-card-ai" : "sc-transcript-card-candidate"
                    }`}
                  >
                    <div className="sc-transcript-header">
                      <span
                        className={`sc-transcript-role ${
                          t.role === "ai" ? "sc-transcript-role-ai" : "sc-transcript-role-candidate"
                        }`}
                      >
                        {t.role === "ai" ? "AI Interviewer" : "You (Candidate)"}
                      </span>
                      {t.timestamp && (
                        <span className="sc-transcript-time">{formatTime(t.timestamp)}</span>
                      )}
                    </div>
                    <div className="sc-transcript-text">{t.message}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No transcript available.</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
