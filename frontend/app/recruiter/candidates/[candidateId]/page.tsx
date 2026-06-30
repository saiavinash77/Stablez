"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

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
      .then(([candRes, intRes]) => {
        setCandidate(candRes);
        setInterviews(intRes.items || []);
      })
      .catch((err) => {
        setError(err.message || "Failed to load candidate details");
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleShortlist = async () => {
    if (!candidateId || shortlisting) return;
    setShortlisting(true);
    try {
      await api.addToShortlist(candidateId);
      alert("Candidate successfully added to shortlist!");
    } catch (err: any) {
      alert(err.message || "Failed to shortlist candidate");
    } finally {
      setShortlisting(false);
    }
  };

  const handleInvite = async () => {
    if (!candidateId || inviting) return;
    setInviting(true);
    try {
      await api.sendInvite(candidateId);
      alert("Interview invitation sent successfully!");
    } catch (err: any) {
      alert(err.message || "Failed to send invitation. Ensure candidate is shortlisted first.");
    } finally {
      setInviting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading candidate details...</p>
        </div>
      </div>
    );
  }

  if (error || !candidate) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg font-semibold mb-4">{error || "Candidate profile not found"}</p>
          <Link href="/recruiter/dashboard" className="text-amber-500 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-10 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Back Link */}
        <Link href="/recruiter/dashboard" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8 transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Recruiter Dashboard
        </Link>

        {/* Profile Card */}
        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 mb-8 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-gray-800">
            <div>
              <h1 className="text-3xl font-bold mb-2">{candidate.name}</h1>
              <p className="text-gray-400">{candidate.email}</p>
              {candidate.desired_role && (
                <div className="mt-3 inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded-full text-sm font-semibold">
                  🎯 Target: {candidate.desired_role}
                </div>
              )}
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={handleShortlist}
                disabled={shortlisting}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-xl transition-all"
              >
                {shortlisting ? "Shortlisting..." : "Shortlist Candidate"}
              </button>
              <button
                onClick={handleInvite}
                disabled={inviting}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-medium rounded-xl transition-all"
              >
                {inviting ? "Sending Invite..." : "Invite to Interview"}
              </button>
            </div>
          </div>

          {/* Layoff Reason / Current Situation */}
          {candidate.layoff_reason && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-lg font-bold mb-3 text-red-400">📋 Layoff / Job Switch Context</h3>
              <p className="text-gray-300 leading-relaxed text-sm bg-red-500/5 border border-red-500/10 rounded-xl p-4">
                {candidate.layoff_reason}
              </p>
            </div>
          )}

          {/* Social Links */}
          {(candidate.linkedin_url || candidate.github_url || candidate.portfolio_url) && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-lg font-bold mb-3">🔗 Professional Links</h3>
              <div className="flex flex-wrap gap-4">
                {candidate.linkedin_url && (
                  <a href={candidate.linkedin_url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl text-sm flex items-center gap-2 transition-all">
                    <span>LinkedIn</span>
                    <span className="text-xs text-gray-500">↗</span>
                  </a>
                )}
                {candidate.github_url && (
                  <a href={candidate.github_url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl text-sm flex items-center gap-2 transition-all">
                    <span>GitHub</span>
                    <span className="text-xs text-gray-500">↗</span>
                  </a>
                )}
                {candidate.portfolio_url && (
                  <a href={candidate.portfolio_url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl text-sm flex items-center gap-2 transition-all">
                    <span>Portfolio</span>
                    <span className="text-xs text-gray-500">↗</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Skills Grid */}
          {candidate.skills && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-lg font-bold mb-4">⚡ Skill Profile</h3>
              <div className="space-y-4">
                {candidate.skills.strong?.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="w-24 text-xs font-bold text-green-400 uppercase tracking-wider">Strong</span>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.strong.map((s: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-400 text-xs rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {candidate.skills.mid?.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="w-24 text-xs font-bold text-amber-400 uppercase tracking-wider">Mid-level</span>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.mid.map((s: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {candidate.skills.weak?.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="w-24 text-xs font-bold text-red-400 uppercase tracking-wider">Improving</span>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.weak.map((s: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Education */}
          {candidate.education?.length > 0 && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-lg font-bold mb-3">🎓 Education</h3>
              <ul className="space-y-3">
                {candidate.education.map((e: any, i: number) => (
                  <li key={i} className="text-gray-300 text-sm">
                    <strong>{e.degree}</strong> at <span className="text-gray-400">{e.school}</span> ({e.year})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Past Roles */}
          {candidate.past_roles?.length > 0 && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-lg font-bold mb-3">💼 Work Experience</h3>
              <ul className="space-y-4">
                {candidate.past_roles.map((r: any, i: number) => (
                  <li key={i} className="text-gray-300 text-sm">
                    <div className="font-semibold text-white">{r.title}</div>
                    <div className="text-gray-400 mb-1">{r.company} · {r.duration}</div>
                    <p className="text-xs text-gray-400 leading-relaxed">{r.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Projects */}
          {candidate.projects?.length > 0 && (
            <div className="py-6">
              <h3 className="text-lg font-bold mb-3">🚀 Key Projects</h3>
              <ul className="space-y-4">
                {candidate.projects.map((p: any, i: number) => (
                  <li key={i} className="text-gray-300 text-sm">
                    <div className="font-semibold text-white flex items-center gap-2">
                      {p.name}
                      {p.link && (
                        <a href={p.link} target="_blank" rel="noopener noreferrer" className="text-amber-500 text-xs hover:underline">
                          Link ↗
                        </a>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mb-1">
                      Tech: {p.tech_stack?.join(", ")}
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">{p.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Interviews Section */}
        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 shadow-xl">
          <h2 className="text-xl font-bold mb-4">🎤 Interview Performance History</h2>
          {interviews.length === 0 ? (
            <p className="text-gray-500 text-sm">No interviews completed by this candidate yet.</p>
          ) : (
            <div className="space-y-4">
              {interviews.map((i: any) => (
                <div key={i.id} className="flex items-center justify-between p-5 border border-gray-800 rounded-xl bg-gray-900/50 hover:border-gray-700 transition-all">
                  <div>
                    <div className="font-semibold text-white capitalize">{i.type} Interview</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {new Date(i.created_at).toLocaleDateString()} · Status: <span className="text-green-400">{i.status}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {i.overall_score !== undefined && (
                      <div className="text-2xl font-bold text-amber-500">
                        {i.overall_score}/20
                      </div>
                    )}
                    <Link
                      href={`/scorecard/${i.id}`}
                      className="px-4 py-2 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 text-amber-500 text-sm font-semibold rounded-lg transition-all"
                    >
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
