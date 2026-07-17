"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn, formatDate, getScoreColor, getScoreLabel } from "@/lib/utils";
import { ScoreBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Skeleton";
import {
  Search,
  Filter,
  Star,
  Mail,
  ChevronDown,
  Briefcase,
  Users,
  TrendingUp,
  Eye,
  CheckCircle2,
  X,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

export default function RecruiterDashboardPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [search, setSearch] = useState({ skills: "", min_score: "" });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [searchMode, setSearchMode] = useState<"basic" | "ai">("basic");
  const [aiQuery, setAiQuery] = useState("");
  const [aiRecommendations, setAiRecommendations] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRequirements, setAiRequirements] = useState<any>(null);

  // Bulk action states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState("");
  const [inviting, setInviting] = useState(false);
  const [showShortlist, setShowShortlist] = useState(false);

  useEffect(() => {
    Promise.all([loadCandidates(), loadShortlist(), loadAnalytics(), loadCampaigns()]).finally(() =>
      setLoading(false)
    );
  }, []);

  const loadCandidates = async () => {
    try {
      const res = await api.searchCandidates({
        skills: search.skills || undefined,
        min_score: search.min_score ? Number(search.min_score) : undefined,
      });
      setCandidates(res.items || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadShortlist = async () => {
    try {
      const res = await api.getShortlist();
      setShortlist(res.items || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadAnalytics = async () => {
    try {
      const res = await api.getAnalytics();
      setAnalytics(res);
    } catch (err) {
      console.error(err);
    }
  };

  const loadCampaigns = async () => {
    try {
      const res = await api.listCampaigns();
      setCampaigns(res.items || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleShortlist = async (candidateId: string) => {
    try {
      await api.addToShortlist(candidateId);
      loadShortlist();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadCandidates();
  };

  const handleAISearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    try {
      const res = await api.getAIRecommendations(aiQuery.trim());
      setAiRequirements(res.requirements);
      setAiRecommendations(res.candidates);
    } catch (err) {
      console.error("AI search failed", err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedIds(selectedIds.length === candidates.length ? [] : candidates.map((c) => c.user_id));
  };

  const handleBulkInvite = async () => {
    if (!selectedCampaignId) { alert("Select a campaign first"); return; }
    if (selectedIds.length === 0) { alert("Select candidates first"); return; }
    setInviting(true);
    try {
      const res = await api.bulkInvite(selectedCampaignId, selectedIds);
      alert(`Invited ${res.invited_count} candidates!`);
      setSelectedIds([]);
      setSelectedCampaignId("");
      loadAnalytics();
      loadShortlist();
    } catch (err: any) {
      alert(err.message || "Failed");
    } finally {
      setInviting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Recruiter Dashboard</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">Discover and vet pre-assessed talent.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowShortlist(!showShortlist)}
              className={cn(
                "btn-secondary text-sm",
                showShortlist && "border-[var(--accent)]/50 text-[var(--accent)]"
              )}
            >
              <Star className="w-4 h-4" />
              Shortlist ({shortlist.length})
            </button>
            <Link href="/recruiter/campaigns" className="btn-primary text-sm">
              <Briefcase className="w-4 h-4" />
              Campaigns
            </Link>
          </div>
        </div>

        {/* Analytics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Candidates Viewed", value: analytics?.candidates_viewed || 0, icon: Eye, color: "var(--info)" },
            { label: "Shortlisted", value: analytics?.shortlists_created || 0, icon: Star, color: "var(--accent)" },
            { label: "Interviews Sent", value: analytics?.interviews_sent || 0, icon: Mail, color: "var(--success)" },
            { label: "Response Rate", value: `${analytics?.response_rate?.toFixed(1) || 0}%`, icon: TrendingUp, color: "var(--warning)" },
          ].map((stat) => (
            <div key={stat.label} className="surface-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[var(--text-tertiary)] font-medium">{stat.label}</span>
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${stat.color}15` }}
                >
                  <stat.icon className="w-3.5 h-3.5" style={{ color: stat.color }} />
                </div>
              </div>
              <div className="text-2xl font-bold text-[var(--text-primary)]">{stat.value}</div>
            </div>
          ))}
        </div>

        {/* Search Mode Toggle */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => setSearchMode("basic")}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              searchMode === "basic"
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            )}
          >
            Basic Search
          </button>
          <button
            onClick={() => setSearchMode("ai")}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-all",
              searchMode === "ai"
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
            )}
          >
            AI-Powered Search
          </button>
        </div>

        {/* Search Area */}
        <div className="surface-card p-4">
          {searchMode === "basic" ? (
            <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[240px] relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
                <input
                  className="input-field pl-10"
                  placeholder="Search skills: React, Python, System Design..."
                  value={search.skills}
                  onChange={(e) => setSearch({ ...search, skills: e.target.value })}
                />
              </div>
              <div className="w-32">
                <input
                  type="number"
                  className="input-field"
                  placeholder="Min score"
                  min={0}
                  max={20}
                  value={search.min_score}
                  onChange={(e) => setSearch({ ...search, min_score: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary text-sm">
                <Search className="w-4 h-4" />
                Search
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={cn("btn-secondary text-sm", showFilters && "border-[var(--accent)]/50")}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>
            </form>
          ) : (
            <form onSubmit={handleAISearch} className="flex flex-col gap-3">
              <div className="relative">
                <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
                <input
                  className="input-field pl-10 w-full"
                  placeholder="Describe what you're looking for (e.g., 'DevOps Engineer with 4+ years, AWS, Terraform')"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                />
              </div>
              <button type="submit" disabled={aiLoading} className="btn-primary text-sm self-start">
                {aiLoading ? "Searching..." : "Get AI Recommendations"}
                <Sparkles className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Expandable Filters */}
          {searchMode === "basic" && showFilters && (
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap gap-4">
              <div>
                <span className="label">Experience Level</span>
                <div className="flex gap-2">
                  {["Junior", "Mid", "Senior", "Staff"].map((level) => (
                    <button key={level} className="btn-ghost text-xs border border-[var(--border-subtle)]">
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="label">Layoff Recency</span>
                <div className="flex gap-2">
                  {["< 1 month", "1-3 months", "3-6 months"].map((r) => (
                    <button key={r} className="btn-ghost text-xs border border-[var(--border-subtle)]">
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="label">Availability</span>
                <div className="flex gap-2">
                  {["Immediate", "2 weeks", "1 month"].map((a) => (
                    <button key={a} className="btn-ghost text-xs border border-[var(--border-subtle)]">
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="surface-raised p-4 flex flex-wrap items-center gap-3 animate-fade-in sticky top-0 z-30">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {selectedIds.length} selected
            </span>
            <select
              className="input-field w-auto text-sm py-2"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
            >
              <option value="">-- Choose Campaign --</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <button
              onClick={handleBulkInvite}
              disabled={inviting || !selectedCampaignId}
              className="btn-primary text-sm"
            >
              <Mail className="w-4 h-4" />
              {inviting ? "Sending..." : "Bulk Invite"}
            </button>
            <button onClick={() => setSelectedIds([])} className="btn-ghost text-sm ml-auto">
              <X className="w-4 h-4" />
              Clear
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Candidate Grid / AI Results */}
          <div className="lg:col-span-2 space-y-4">
            {searchMode === "basic" ? (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="section-title">Verified Talent Pool</h2>
                  {candidates.length > 0 && (
                    <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer hover:text-[var(--text-primary)] transition-colors">
                      <input
                        type="checkbox"
                        className="rounded border-[var(--border-default)] bg-[var(--bg-base)] text-[var(--accent)] focus:ring-[var(--accent)]"
                        checked={selectedIds.length === candidates.length && candidates.length > 0}
                        onChange={handleSelectAll}
                      />
                      Select all
                    </label>
                  )}
                </div>

                {candidates.length === 0 ? (
                  <EmptyState
                    icon="search"
                    title="No candidates match"
                    description="Try adjusting your search filters or minimum score threshold."
                  />
                ) : (
                  <div className="space-y-3">
                    {candidates.map((c: any) => {
                      const isSelected = selectedIds.includes(c.user_id);
                      const isShortlisted = shortlist.some((s: any) => s.candidate_id === c.user_id);
                      const score = c.overall_score;
                      const skills = c.skills?.strong || [];

                      return (
                        <div
                          key={c.id}
                          className={cn(
                            "surface-card p-5 transition-all",
                            isSelected && "border-[var(--accent)]/40 bg-[var(--accent)]/5"
                          )}
                        >
                          <div className="flex items-start gap-4">
                            <input
                              type="checkbox"
                              className="mt-1.5 rounded border-[var(--border-default)] bg-[var(--bg-base)] text-[var(--accent)] focus:ring-[var(--accent)] cursor-pointer"
                              checked={isSelected}
                              onChange={() => handleSelect(c.user_id)}
                            />
                            <Avatar name={c.name} size="md" className="shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <h3 className="font-semibold text-[var(--text-primary)]">{c.name}</h3>
                                  <p className="text-xs text-[var(--text-tertiary)]">{c.email}</p>
                                </div>
                                {score !== null && score !== undefined && (
                                  <ScoreBadge score={score} size="sm" />
                                )}
                              </div>

                              {/* Skills */}
                              <div className="flex flex-wrap gap-1.5 mt-2.5">
                                {skills.slice(0, 4).map((s: string) => (
                                  <span
                                    key={s}
                                    className="text-[11px] px-2 py-0.5 bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20 rounded-full font-medium"
                                  >
                                    {s}
                                  </span>
                                ))}
                                {skills.length > 4 && (
                                  <span className="text-[11px] px-2 py-0.5 text-[var(--text-tertiary)]">
                                    +{skills.length - 4}
                                  </span>
                                )}
                              </div>

                              {/* Meta */}
                              <div className="flex items-center gap-3 mt-2 text-xs text-[var(--text-tertiary)]">
                                {c.desired_role && <span>Target: {c.desired_role}</span>}
                                {c.linkedin_url && (
                                  <a href={c.linkedin_url} target="_blank" rel="noopener" className="hover:text-[var(--accent)] transition-colors">
                                    LinkedIn
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)]">
                            <Link
                              href={`/recruiter/candidates/${c.user_id}`}
                              className="btn-ghost text-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Profile
                            </Link>
                            <button
                              onClick={() => handleShortlist(c.user_id)}
                              className={cn(
                                "btn-ghost text-xs",
                                isShortlisted && "text-[var(--accent)]"
                              )}
                            >
                              <Star className={cn("w-3.5 h-3.5", isShortlisted && "fill-current")} />
                              {isShortlisted ? "Shortlisted" : "Shortlist"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="section-title flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                  AI Recommendations
                </h2>
                {aiRequirements && (
                  <div className="surface-card p-4 mb-4">
                    <p className="text-xs text-[var(--text-tertiary)] mb-2">Understood requirements:</p>
                    <pre className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap bg-[var(--bg-base)] p-3 rounded-lg">
                      {JSON.stringify(aiRequirements, null, 2)}
                    </pre>
                  </div>
                )}
                {aiLoading ? (
                  <div className="text-center py-8 text-[var(--text-secondary)]">
                    <Sparkles className="w-8 h-8 animate-spin mx-auto mb-3" />
                    Finding the best matches...
                  </div>
                ) : aiRecommendations.length === 0 ? (
                  <EmptyState
                    icon="search"
                    title="No AI recommendations yet"
                    description="Try entering a natural language query like 'Senior Frontend Engineer with React and TypeScript'."
                  />
                ) : (
                  <div className="space-y-3">
                    {aiRecommendations.map((item: any) => {
                      const c = item.candidate;
                      const isShortlisted = shortlist.some((s: any) => s.candidate_id === c.user_id);
                      const score = c.overall_score;
                      const skills = c.skills?.strong || [];

                      return (
                        <div
                          key={c.id}
                          className="surface-card p-5 transition-all"
                        >
                          <div className="flex items-start gap-4">
                            <Avatar name={c.name} size="md" className="shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <h3 className="font-semibold text-[var(--text-primary)]">{c.name}</h3>
                                  <p className="text-xs text-[var(--text-tertiary)]">{c.email}</p>
                                </div>
                                <div className="text-right">
                                  {score !== null && score !== undefined && (
                                    <ScoreBadge score={score} size="sm" />
                                  )}
                                  <div className="text-xs text-[var(--accent)] font-semibold mt-1">
                                    {item.match_score}% Match
                                  </div>
                                </div>
                              </div>

                              {/* Match Explanation */}
                              {item.explanation && (
                                <p className="text-xs text-[var(--text-secondary)] mt-2 bg-[var(--accent)]/5 p-2 rounded-lg">
                                  {item.explanation}
                                </p>
                              )}

                              {/* Skills */}
                              <div className="flex flex-wrap gap-1.5 mt-2.5">
                                {skills.slice(0, 4).map((s: string) => (
                                  <span
                                    key={s}
                                    className="text-[11px] px-2 py-0.5 bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20 rounded-full font-medium"
                                  >
                                    {s}
                                  </span>
                                ))}
                                {skills.length > 4 && (
                                  <span className="text-[11px] px-2 py-0.5 text-[var(--text-tertiary)]">
                                    +{skills.length - 4}
                                  </span>
                                )}
                              </div>

                              {/* Meta */}
                              <div className="flex items-center gap-3 mt-2 text-xs text-[var(--text-tertiary)]">
                                {c.desired_role && <span>Target: {c.desired_role}</span>}
                                {c.linkedin_url && (
                                  <a href={c.linkedin_url} target="_blank" rel="noopener" className="hover:text-[var(--accent)] transition-colors">
                                    LinkedIn
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)]">
                            <Link
                              href={`/recruiter/candidates/${c.user_id}`}
                              className="btn-ghost text-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Profile
                            </Link>
                            <button
                              onClick={() => handleShortlist(c.user_id)}
                              className={cn(
                                "btn-ghost text-xs",
                                isShortlisted && "text-[var(--accent)]"
                              )}
                            >
                              <Star className={cn("w-3.5 h-3.5", isShortlisted && "fill-current")} />
                              {isShortlisted ? "Shortlisted" : "Shortlist"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Shortlist + Tips */}
          <div className="space-y-6">
            {/* Shortlist Panel */}
            <div className={cn("surface-card p-5", !showShortlist && "lg:block hidden")}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="section-title flex items-center gap-2">
                  <Star className="w-4 h-4 text-[var(--accent)]" />
                  My Shortlist
                </h3>
                <span className="text-xs text-[var(--text-tertiary)]">{shortlist.length}</span>
              </div>

              {shortlist.length === 0 ? (
                <p className="text-sm text-[var(--text-tertiary)] text-center py-4">
                  No candidates shortlisted yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {shortlist.map((s: any) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-3 p-3 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl hover:border-[var(--border-default)] transition-all"
                    >
                      <Avatar name={s.candidate_name} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {s.candidate_name}
                        </div>
                        <div className="text-[11px] text-[var(--text-tertiary)]">
                          {s.candidate_score !== null ? `${s.candidate_score}/20` : "No score"}
                        </div>
                      </div>
                      <Link
                        href={`/recruiter/candidates/${s.candidate_id}`}
                        className="text-[var(--accent)] hover:underline text-xs font-medium shrink-0"
                      >
                        View
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tips */}
            <div className="surface-card p-5">
              <h3 className="section-title mb-3">Pro Tips</h3>
              <ul className="space-y-2.5">
                {[
                  "Candidates with scores 16+ are in the top 20%.",
                  "Use bulk invite to reach multiple candidates at once.",
                  "Filter by layoff recency for urgent hires.",
                ].map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
