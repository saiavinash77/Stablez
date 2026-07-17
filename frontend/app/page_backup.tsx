"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn, formatDate, getScoreColor, getScoreLabel } from "@/lib/utils";
import { ScoreBadge } from "@/components/ui/Badge";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Skeleton";
import {
  Mic,
  FileText,
  Bot,
  Users,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Zap,
  Award,
} from "lucide-react";

export default function CandidateDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.getDashboard();
      if (!res.profile) {
        router.push("/onboard");
        return;
      }
      setData(res);
    } catch {
      router.push("/onboard");
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = async () => {
    try {
      const res = await api.startInterview("generalist");
      router.push(`/interview/${res.id}`);
    } catch (err: any) {
      alert(err.message || "Failed to start interview");
    }
  };

  if (loading) return <PageLoader />;
  if (!data) return <PageLoader />;

  const profile = data.profile;
  const interviews = data.interviews || [];
  const invitations = interviews.filter((i: any) => i.status === "pending");
  const history = interviews.filter((i: any) => i.status !== "pending");
  const latestScore = data.latest_score;
  const progress = profile?.interview_ready ? (latestScore !== null ? 3 : 2) : 1;

  const steps = [
    { label: "Onboarded", icon: CheckCircle2, done: true },
    { label: "Interview Ready", icon: Mic, done: profile?.interview_ready },
    { label: "Score Earned", icon: Award, done: latestScore !== null },
    { label: "Profile Shared", icon: TrendingUp, done: false },
  ];

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Welcome + Next Action */}
        <div className="surface-card p-6 md:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--accent)]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

          <div className="relative">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className="text-sm text-[var(--text-secondary)] mb-1">Welcome back</p>
                <h1 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)]">
                  {profile?.name || "Candidate"}
                </h1>
              </div>
              {profile?.layoff_verified ? (
                <span className="badge badge-status-verified shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified
                </span>
              ) : (
                <span className="badge badge-status-pending shrink-0">
                  <AlertCircle className="w-3 h-3" />
                  Pending
                </span>
              )}
            </div>

            {/* Progress Rail */}
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
              {steps.map((step, i) => {
                const StepIcon = step.icon;
                const isDone = step.done;
                const isCurrent = i === progress;
                return (
                  <div key={step.label} className="flex items-center gap-2 shrink-0">
                    <div
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all",
                        isDone
                          ? "bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/20"
                          : isCurrent
                          ? "bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 animate-pulse-glow"
                          : "bg-[var(--bg-base)] text-[var(--text-tertiary)] border border-[var(--border-subtle)]"
                      )}
                    >
                      <StepIcon className="w-3.5 h-3.5" />
                      {step.label}
                    </div>
                    {i < steps.length - 1 && (
                      <div
                        className={cn(
                          "w-6 h-px shrink-0",
                          isDone ? "bg-[var(--success)]/30" : "bg-[var(--border-subtle)]"
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Primary CTA */}
            {progress < 3 ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[var(--accent)]/5 border border-[var(--accent)]/10 rounded-xl p-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[var(--accent)]" />
                    {progress === 1 ? "Complete your first voice interview" : "Earn your verified scorecard"}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    {progress === 1
                      ? "Show recruiters what you can do. One proctored interview unlocks your profile."
                      : "Your scorecard is the credential that replaces your resume. Let's build it."}
                  </p>
                </div>
                <button onClick={handleStartInterview} className="btn-primary shrink-0">
                  <Mic className="w-4 h-4" />
                  Start Interview
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[var(--success)]/5 border border-[var(--success)]/10 rounded-xl p-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[var(--success)]" />
                    Your scorecard is ready!
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    Share it with recruiters or retake the interview to improve your score.
                  </p>
                </div>
                <Link href={`/scorecard/${history[0]?.id}`} className="btn-primary shrink-0 bg-[var(--success)] hover:bg-[var(--success)]">
                  <FileText className="w-4 h-4" />
                  View Scorecard
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="section-title">Interviews</span>
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/10 flex items-center justify-center">
                <Mic className="w-4 h-4 text-[var(--accent)]" />
              </div>
            </div>
            <div className="text-3xl font-bold text-[var(--text-primary)]">{data.interview_count || 0}</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">Completed interviews</div>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="section-title">Latest Score</span>
              <div className="w-8 h-8 rounded-lg bg-[var(--success)]/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[var(--success)]" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className="text-3xl font-bold tabular-nums"
                style={{ color: latestScore !== null ? getScoreColor(latestScore) : "var(--text-tertiary)" }}
              >
                {latestScore !== null ? latestScore : "—"}
              </span>
              {latestScore !== null && <span className="text-sm text-[var(--text-tertiary)]">/20</span>}
            </div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">
              {latestScore !== null ? getScoreLabel(latestScore) : "No score yet"}
            </div>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="section-title">Status</span>
              <div className="w-8 h-8 rounded-lg bg-[var(--info)]/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-[var(--info)]" />
              </div>
            </div>
            <div className="text-lg font-semibold text-[var(--text-primary)]">
              {profile?.interview_ready ? "Ready for Matching" : "Complete Interview"}
            </div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">
              {profile?.interview_ready
                ? "Recruiters can discover your profile"
                : "Finish onboarding to unlock"}
            </div>
          </div>
        </div>

        {/* Invitations */}
        {invitations.length > 0 && (
          <div className="surface-card p-6">
            <h2 className="section-title mb-4">Job Vetting Invitations</h2>
            <div className="space-y-3">
              {invitations.map((i: any) => (
                <div
                  key={i.id}
                  className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl gap-4 hover:border-[var(--accent)]/30 transition-all"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] px-2 py-0.5 bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] font-bold uppercase tracking-wider rounded-md">
                        {i.campaign?.agent_persona || "Technical"}
                      </span>
                      <span className="text-[10px] text-[var(--text-tertiary)]">
                        {i.campaign?.company_name || "Hiring Partner"}
                      </span>
                    </div>
                    <h3 className="font-semibold text-[var(--text-primary)]">{i.campaign?.title || "Assessment"}</h3>
                    {i.campaign?.focus_skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {i.campaign.focus_skills.map((s: string, idx: number) => (
                          <span
                            key={idx}
                            className="text-[11px] px-2 py-0.5 bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] text-[var(--text-secondary)] rounded-full"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <Link href={`/interview/${i.id}`} className="btn-primary text-sm shrink-0">
                    <Mic className="w-4 h-4" />
                    Start Interview
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interview History */}
        <div className="surface-card p-6">
          <h2 className="section-title mb-4">Interview History</h2>
          {history.length === 0 ? (
            <EmptyState
              icon="inbox"
              title="No interviews yet"
              description="Complete your first AI interview to see your scorecard here."
              action={
                <button onClick={handleStartInterview} className="btn-primary text-sm">
                  <Mic className="w-4 h-4" />
                  Start First Interview
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {history.map((i: any) => (
                <div
                  key={i.id}
                  className="flex items-center gap-4 p-4 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl hover:border-[var(--border-default)] transition-all group"
                >
                  <div className="w-10 h-10 rounded-lg bg-[var(--bg-surface-raised)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-[var(--text-tertiary)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--text-primary)] capitalize">{i.type} Interview</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-[var(--bg-surface-raised)] text-[var(--text-tertiary)] rounded">
                        {i.status}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      {formatDate(i.created_at)} · {i.questions?.length || 0} questions
                    </div>
                  </div>
                  {i.overall_score !== null && (
                    <ScoreBadge score={i.overall_score} size="sm" />
                  )}
                  <Link
                    href={`/scorecard/${i.id}`}
                    className="btn-ghost text-sm opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    View
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/agent/chat" className="surface-card p-5 hover:border-[var(--accent)]/30 transition-all group">
            <div className="w-10 h-10 rounded-lg bg-[var(--info)]/10 flex items-center justify-center mb-3">
              <Bot className="w-5 h-5 text-[var(--info)]" />
            </div>
            <h3 className="font-semibold text-[var(--text-primary)] text-sm mb-1 group-hover:text-[var(--accent)] transition-colors">
              AI Career Coach
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">Get personalized advice and interview prep.</p>
          </Link>

          <Link href="/candidate/feed" className="surface-card p-5 hover:border-[var(--accent)]/30 transition-all group">
            <div className="w-10 h-10 rounded-lg bg-[var(--success)]/10 flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-[var(--success)]" />
            </div>
            <h3 className="font-semibold text-[var(--text-primary)] text-sm mb-1 group-hover:text-[var(--accent)] transition-colors">
              Communities
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">Connect with other laid-off professionals.</p>
          </Link>

          <div className="surface-card p-5 opacity-60">
            <div className="w-10 h-10 rounded-lg bg-[var(--warning)]/10 flex items-center justify-center mb-3">
              <Award className="w-5 h-5 text-[var(--warning)]" />
            </div>
            <h3 className="font-semibold text-[var(--text-primary)] text-sm mb-1">Coming Soon</h3>
            <p className="text-xs text-[var(--text-secondary)]">Job matching and recruiter outreach.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
