"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { cn, getScoreColor, getScoreLabel } from "@/lib/utils";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  Award,
  Clock,
  MessageSquare,
  Download,
  Share2,
  Linkedin,
  Copy,
  CheckCircle2,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Target,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Star,
  Shield,
  Sparkles,
} from "lucide-react";

export default function ScorecardPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (sessionId) {
      api.getScorecard(sessionId)
        .then(setData)
        .catch((err) => addToast({ type: "error", title: "Failed to load scorecard", message: err.message }))
        .finally(() => setLoading(false));
    }
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin" />
          <p className="text-sm text-[var(--text-secondary)]">Generating scorecard...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-[var(--warning)] mx-auto" />
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Scorecard not found</h2>
          <p className="text-sm text-[var(--text-secondary)]">This interview session may not exist or has expired.</p>
        </div>
      </div>
    );
  }

  const overallScore = data.overall_score || 0;
  const maxScore = data.max_score || 20;
  const scorePercent = (overallScore / maxScore) * 100;
  const subScores = data.scores || {};
  const radarData = [
    { dimension: "Accuracy", score: subScores.accuracy || 0, fullMark: 5 },
    { dimension: "Clarity", score: subScores.clarity || 0, fullMark: 5 },
    { dimension: "Problem\nSolving", score: subScores.problem_solving || 0, fullMark: 5 },
  ];
  const strengths = data.strengths || [];
  const weaknesses = data.weaknesses || [];
  const improvements = data.suggested_improvements || [];
  const roleFit = data.recommended_role_fit || "";
  const transcript = data.transcript || [];

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    addToast({ type: "success", title: "Link copied to clipboard!" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    addToast({ type: "info", title: "PDF download coming soon" });
  };

  return (
    <div className="min-h-screen pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Performance Scorecard</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Comprehensive AI-evaluated interview assessment
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleCopyLink} className="btn-secondary text-sm">
              {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied" : "Copy Link"}
            </button>
            <button onClick={handleDownloadPDF} className="btn-secondary text-sm">
              <Download className="w-4 h-4" />
              PDF
            </button>
            <button className="btn-primary text-sm">
              <Share2 className="w-4 h-4" />
              Share
            </button>
          </div>
        </div>

        {/* Certificate Header — Hero Score Display */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-surface)] via-[var(--bg-surface)] to-[var(--bg-base)]">
          {/* Decorative gradient glow */}
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${getScoreColor(overallScore)}, transparent)` }} />
          <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${getScoreColor(overallScore)}, transparent)` }} />
          
          <div className="relative p-8 sm:p-12 flex flex-col md:flex-row items-center gap-8">
            {/* Score Circle */}
            <div className="relative shrink-0">
              <div className="w-36 h-36 rounded-full flex items-center justify-center border-4 transition-all duration-500" style={{ borderColor: getScoreColor(overallScore) }}>
                <div className="text-center">
                  <div className="text-5xl font-bold tracking-tight" style={{ color: getScoreColor(overallScore) }}>
                    {overallScore.toFixed(1)}
                  </div>
                  <div className="text-xs font-medium text-[var(--text-tertiary)] mt-0.5">out of {maxScore}</div>
                </div>
              </div>
              <div className="absolute -top-1 -right-1">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 bg-[var(--bg-base)]" style={{ borderColor: getScoreColor(overallScore), color: getScoreColor(overallScore) }}>
                  {scorePercent >= 90 ? "A" : scorePercent >= 70 ? "B" : scorePercent >= 50 ? "C" : "D"}
                </div>
              </div>
            </div>

            {/* Score Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-3 border" style={{ backgroundColor: `${getScoreColor(overallScore)}15`, borderColor: `${getScoreColor(overallScore)}30`, color: getScoreColor(overallScore) }}>
                <Award className="w-3.5 h-3.5" />
                {getScoreLabel(overallScore)}
              </div>
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Candidate Assessment Summary</h2>
              {roleFit && (
                <p className="text-base text-[var(--text-secondary)]">
                  Recommended fit: <span className="font-semibold text-[var(--accent)]">{roleFit}</span>
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-4 text-xs text-[var(--text-tertiary)]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {transcript.length} questions answered
                </span>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  AI-Evaluated
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  NVIDIA NIM Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Accuracy", value: subScores.accuracy || 0, max: 5, color: "var(--score-excellent)" },
            { label: "Clarity", value: subScores.clarity || 0, max: 5, color: "var(--score-good)" },
            { label: "Problem Solving", value: subScores.problem_solving || 0, max: 5, color: "var(--score-average)" },
          ].map((metric) => (
            <div key={metric.label} className="surface-card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">{metric.label}</span>
                <span className="text-lg font-bold" style={{ color: metric.color }}>{metric.value.toFixed(1)}<span className="text-xs text-[var(--text-tertiary)]">/{metric.max}</span></span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(metric.value / metric.max) * 100}%`, backgroundColor: metric.color }} />
              </div>
            </div>
          ))}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar Chart */}
          <div className="surface-card p-6">
            <h3 className="section-title mb-4">Dimension Breakdown</h3>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis dataKey="dimension" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} />
                <Radar name="Score" dataKey="score" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="space-y-4">
            {/* Strengths */}
            <div className="surface-card p-5">
              <h3 className="section-title flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                Key Strengths
              </h3>
              {strengths.length > 0 ? (
                <ul className="space-y-2">
                  {strengths.map((s: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--success)] mt-1.5 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-tertiary)]">No strengths recorded.</p>
              )}
            </div>

            {/* Weaknesses */}
            <div className="surface-card p-5">
              <h3 className="section-title flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                Areas to Improve
              </h3>
              {weaknesses.length > 0 ? (
                <ul className="space-y-2">
                  {weaknesses.map((w: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                      <div className="w-1.5 h-1.5 rounded-full bg-[var(--warning)] mt-1.5 shrink-0" />
                      {w}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--text-tertiary)]">No weaknesses identified.</p>
              )}
            </div>
          </div>
        </div>

        {/* Suggested Improvements */}
        {improvements.length > 0 && (
          <div className="surface-card p-6">
            <h3 className="section-title flex items-center gap-2 mb-4">
              <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
              Suggested Improvements
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {improvements.map((imp: string, i: number) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-base)] border border-[var(--border-subtle)]">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--accent-glow)" }}>
                    <span className="text-xs font-bold text-[var(--accent)]">{i + 1}</span>
                  </div>
                  <p className="text-sm text-[var(--text-primary)]">{imp}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recruiter CTA Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--accent)]/20 bg-gradient-to-r from-[var(--accent)]/5 via-[var(--accent)]/10 to-[var(--accent)]/5 p-8">
          <div className="relative flex flex-col sm:flex-row items-center gap-6">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "var(--accent-glow)" }}>
              <Target className="w-8 h-8 text-[var(--accent)]" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Interested in this candidate?</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Reach out directly or schedule a second-round interview with verified performance data.
              </p>
            </div>
            <div className="flex gap-3">
              <button className="btn-primary text-sm">
                <MessageSquare className="w-4 h-4" />
                Contact Candidate
              </button>
              <button className="btn-secondary text-sm">
                <ArrowUpRight className="w-4 h-4" />
                Schedule Interview
              </button>
            </div>
          </div>
        </div>

        {/* Transcript Accordion */}
        {transcript.length > 0 && (
          <div className="surface-card overflow-hidden">
            <div className="p-6 pb-4">
              <h3 className="section-title flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
                Full Interview Transcript
                <span className="text-xs text-[var(--text-tertiary)] font-normal ml-2">
                  ({transcript.length} exchanges)
                </span>
              </h3>
            </div>
            <div className="space-y-1 px-6 pb-6">
              {transcript.map((item: any, i: number) => {
                const qId = `q-${i}`;
                const isOpen = transcriptOpen === qId;
                return (
                  <div key={qId} className="rounded-xl border border-[var(--border-subtle)] overflow-hidden">
                    <button
                      onClick={() => setTranscriptOpen(isOpen ? null : qId)}
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-[var(--bg-surface-raised)] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ backgroundColor: "var(--accent-glow)", color: "var(--accent)" }}>
                          Q{i + 1}
                        </div>
                        <span className="text-sm font-medium text-[var(--text-primary)] truncate max-w-md">
                          {item.question || item.message || "Question"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.scores && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: "var(--success-bg)", color: "var(--success)" }}>
                            {item.scores.accuracy || "—"}
                          </span>
                        )}
                        {isOpen ? <ChevronUp className="w-4 h-4 text-[var(--text-tertiary)]" /> : <ChevronDown className="w-4 h-4 text-[var(--text-tertiary)]" />}
                      </div>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 border-t border-[var(--border-subtle)]">
                        <div className="mt-3 space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-[var(--accent)] mb-1">Question</p>
                            <p className="text-sm text-[var(--text-primary)] bg-[var(--bg-base)] p-3 rounded-lg">
                              {item.question || item.message || "—"}
                            </p>
                          </div>
                          {item.answer && (
                            <div>
                              <p className="text-xs font-semibold text-[var(--success)] mb-1">Answer</p>
                              <p className="text-sm text-[var(--text-primary)] bg-[var(--bg-base)] p-3 rounded-lg">
                                {item.answer}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}