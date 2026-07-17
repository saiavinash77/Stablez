"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import { ScoreBadge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/Skeleton";
import { ArrowLeft, Star, Mail, CheckCircle2, AlertCircle, Briefcase, GraduationCap, Rocket, Linkedin, Github, Globe } from "lucide-react";

export default function RecruiterCandidateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const candidateId = params?.candidateId as string;

  const [candidate, setCandidate] = useState<any>(null);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shortlisting, setShortlisting] = useState(false);
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    if (!candidateId) return;
    Promise.all([
      api.getCandidate(candidateId),
      api.listInterviews(candidateId).catch(() => ({ items: [] }))
    ])
      .then(([candRes, intRes]) => { setCandidate(candRes); setInterviews(intRes.items || []); })
      .catch((err) => { setError(err.message || "Failed to load candidate details"); })
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleShortlist = async () => {
    if (!candidateId || shortlisting) return;
    setShortlisting(true);
    try { await api.addToShortlist(candidateId); alert("Candidate successfully added to shortlist!"); }
    catch (err: any) { alert(err.message || "Failed to shortlist candidate"); }
    finally { setShortlisting(false); }
  };

  const handleInvite = async () => {
    if (!candidateId || inviting) return;
    setInviting(true);
    try { await api.sendInvite(candidateId); alert("Interview invitation sent successfully!"); }
    catch (err: any) { alert(err.message || "Failed to send invitation. Ensure candidate is shortlisted first."); }
    finally { setInviting(false); }
  };

  if (loading) return <PageLoader />;

  if (error || !candidate) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-[var(--danger)] mx-auto mb-3" />
          <p className="text-lg font-semibold text-[var(--text-primary)] mb-2">{error || "Candidate not found"}</p>
          <Link href="/recruiter/dashboard" className="btn-ghost text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Link href="/recruiter/dashboard" className="btn-ghost text-sm mb-6 inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {/* Profile Card */}
        <div className="surface-card p-6 md:p-8 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[var(--border-subtle)]">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-[var(--text-primary)] mb-1">{candidate.name}</h1>
              <p className="text-sm text-[var(--text-secondary)]">{candidate.email}</p>
              {candidate.desired_role && (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] rounded-full text-xs font-semibold">
                  <Star className="w-3 h-3" />
                  Target: {candidate.desired_role}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={handleShortlist} disabled={shortlisting} className="btn-secondary text-sm">
                <Star className={cn("w-4 h-4", shortlisting && "fill-current")} />
                {shortlisting ? "Shortlisting..." : "Shortlist"}
              </button>
              <button onClick={handleInvite} disabled={inviting} className="btn-primary text-sm">
                <Mail className="w-4 h-4" />
                {inviting ? "Sending..." : "Invite"}
              </button>
            </div>
          </div>

          {candidate.layoff_reason && (
            <div className="py-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Briefcase className="w-4 h-4" /> Layoff / Job Switch Context
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed bg-[var(--danger-bg)] border border-[var(--danger)]/10 rounded-xl p-4">
                {candidate.layoff_reason}
              </p>
            </div>
          )}

          {/* Links */}
          {(candidate.linkedin_url || candidate.github_url || candidate.portfolio_url) && (
            <div className="py-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3">Professional Links</h3>
              <div className="flex flex-wrap gap-3">
                {candidate.linkedin_url && (
                  <a href={candidate.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-all">
                    <Linkedin className="w-4 h-4" /> LinkedIn
                  </a>
                )}
                {candidate.github_url && (
                  <a href={candidate.github_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-all">
                    <Github className="w-4 h-4" /> GitHub
                  </a>
                )}
                {candidate.portfolio_url && (
                  <a href={candidate.portfolio_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-all">
                    <Globe className="w-4 h-4" /> Portfolio
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Skills */}
          {candidate.skills && (
            <div className="py-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-4">Skill Profile</h3>
              <div className="space-y-3">
                {candidate.skills.strong?.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-bold text-[var(--success)] w-16 shrink-0">Strong</span>
                    {candidate.skills.strong.map((s: string, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20 text-xs rounded-full font-medium">{s}</span>
                    ))}
                  </div>
                )}
                {candidate.skills.mid?.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-bold text-[var(--accent)] w-16 shrink-0">Mid</span>
                    {candidate.skills.mid.map((s: string, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 text-xs rounded-full font-medium">{s}</span>
                    ))}
                  </div>
                )}
                {candidate.skills.weak?.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-bold text-[var(--warning)] w-16 shrink-0">Improve</span>
                    {candidate.skills.weak.map((s: string, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning)]/20 text-xs rounded-full font-medium">{s}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Education */}
          {candidate.education?.length > 0 && (
            <div className="py-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <GraduationCap className="w-4 h-4" /> Education
              </h3>
              <ul className="space-y-2">
                {candidate.education.map((e: any, i: number) => (
                  <li key={i} className="text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{e.degree}</strong> at <span>{e.school}</span> <span className="text-[var(--text-tertiary)]">({e.year})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Past Roles */}
          {candidate.past_roles?.length > 0 && (
            <div className="py-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Briefcase className="w-4 h-4" /> Work Experience
              </h3>
              <ul className="space-y-4">
                {candidate.past_roles.map((r: any, i: number) => (
                  <li key={i} className="text-sm">
                    <div className="font-semibold text-[var(--text-primary)]">{r.title}</div>
                    <div className="text-[var(--text-secondary)] text-xs mb-1">{r.company} · {r.duration}</div>
                    <p className="text-xs text-[var(--text-tertiary)] leading-relaxed">{r.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Projects */}
          {candidate.projects?.length > 0 && (
            <div className="py-6">
              <h3 className="text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-2">
                <Rocket className="w-4 h-4" /> Key Projects
              </h3>
              <ul className="space-y-4">
                {candidate.projects.map((p: any, i: number) => (
                  <li key={i} className="text-sm">
                    <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      {p.name}
                      {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] text-xs hover:underline">Link ↗</a>}
                    </div>
                    <div className="text-[10px] text-[var(--text-tertiary)] mb-1">Tech: {p.tech_stack?.join(", ")}</div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{p.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Interviews */}
        <div className="surface-card p-6 md:p-8">
          <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">Interview Performance History</h2>
          {interviews.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)]">No interviews completed by this candidate yet.</p>
          ) : (
            <div className="space-y-3">
              {interviews.map((i: any) => (
                <div key={i.id} className="flex items-center justify-between p-4 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl hover:border-[var(--border-default)] transition-all">
                  <div>
                    <div className="font-semibold text-sm text-[var(--text-primary)] capitalize">{i.type} Interview</div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      {formatDate(i.created_at)} · Status: <span className="text-[var(--success)]">{i.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {i.overall_score !== undefined && <ScoreBadge score={i.overall_score} size="sm" />}
                    <Link href={`/scorecard/${i.id}`} className="btn-ghost text-xs">
                      View Scorecard
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
