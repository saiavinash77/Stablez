"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PageLoader } from "@/components/ui/Skeleton";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

export default function CandidateProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    desired_role: "", layoff_reason: "", mobile_number: "",
    linkedin_url: "", github_url: "", portfolio_url: "",
    skills_strong: "", skills_mid: "", skills_weak: "",
    profession: "", last_company: "",
  });

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    try {
      const res = await api.getProfile();
      setProfile(res);
      setForm({
        desired_role: res.desired_role || "", layoff_reason: res.layoff_reason || "",
        mobile_number: res.mobile_number || "", linkedin_url: res.linkedin_url || "",
        github_url: res.github_url || "", portfolio_url: res.portfolio_url || "",
        skills_strong: (res.skills?.strong || []).join(", "),
        skills_mid: (res.skills?.mid || []).join(", "),
        skills_weak: (res.skills?.weak || []).join(", "),
        profession: res.profession || "", last_company: res.last_company || "",
      });
    } catch (err: any) {
      if (err.message?.includes("401")) { router.push("/login"); return; }
      setError(err.message || "Failed to load profile");
    } finally { setLoading(false); }
  };

  const handleSave = async () => {
    setSaving(true); setError(""); setSuccess("");
    try {
      await api.updateProfile({
        desired_role: form.desired_role || undefined,
        layoff_reason: form.layoff_reason || undefined,
        mobile_number: form.mobile_number || undefined,
        linkedin_url: form.linkedin_url || undefined,
        github_url: form.github_url || undefined,
        portfolio_url: form.portfolio_url || undefined,
        profession: form.profession || undefined,
        last_company: form.last_company || undefined,
        skills: {
          strong: form.skills_strong.split(",").map((s: string) => s.trim()).filter(Boolean),
          mid: form.skills_mid.split(",").map((s: string) => s.trim()).filter(Boolean),
          weak: form.skills_weak.split(",").map((s: string) => s.trim()).filter(Boolean),
        },
      });
      setSuccess("Profile updated successfully!");
      setEditing(false);
      loadProfile();
    } catch (err: any) { setError(err.message || "Failed to save profile"); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader />;
  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-[var(--danger)] mx-auto mb-3" />
          <p className="text-lg font-semibold text-[var(--text-primary)] mb-2">Profile not found</p>
          <Link href="/candidate/dashboard" className="btn-ghost text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <Link href="/candidate/dashboard" className="btn-ghost text-sm mb-6 inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Dashboard
        </Link>

        {error && (
          <div className="mb-4 bg-[var(--danger-bg)] border border-[var(--danger)]/20 text-[var(--danger)] px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 bg-[var(--success-bg)] border border-[var(--success)]/20 text-[var(--success)] px-4 py-3 rounded-xl text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {success}
          </div>
        )}

        <div className="surface-card p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[var(--text-primary)]">{profile.name}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {profile.profession && <span className="text-sm font-medium text-[var(--accent)]">{profile.profession}</span>}
                {profile.profession && profile.last_company && <span className="text-sm text-[var(--text-tertiary)]">•</span>}
                {profile.last_company && <span className="text-sm text-[var(--text-secondary)]">{profile.last_company}</span>}
              </div>
              <p className="text-sm text-[var(--text-secondary)] mt-1">{profile.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="badge badge-status-info">Professional profile</span>
                {profile.interview_ready ? <span className="badge badge-status-verified">Ready for matching</span> : <span className="badge badge-status-pending">Interview prep in progress</span>}
              </div>
            </div>
            <button onClick={() => setEditing(!editing)} className="btn-primary text-sm">
              {editing ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          {editing ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Profession</label>
                  <input className="input-field" value={form.profession} onChange={(e) => setForm({ ...form, profession: e.target.value })} placeholder="e.g. Frontend Engineer" />
                </div>
                <div>
                  <label className="label">Last Company</label>
                  <input className="input-field" value={form.last_company} onChange={(e) => setForm({ ...form, last_company: e.target.value })} placeholder="e.g. Google" />
                </div>
              </div>
              <div>
                <label className="label">Desired Role</label>
                <input className="input-field" value={form.desired_role} onChange={(e) => setForm({ ...form, desired_role: e.target.value })} placeholder="e.g. Senior Frontend Engineer" />
              </div>
              <div>
                <label className="label">Mobile Number</label>
                <input type="tel" className="input-field" value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: e.target.value })} placeholder="+1 (555) 123-4567" />
              </div>
              <div>
                <label className="label">Layoff / Situation Context</label>
                <textarea rows={3} className="input-field resize-none" value={form.layoff_reason} onChange={(e) => setForm({ ...form, layoff_reason: e.target.value })} placeholder="Briefly describe your situation..." />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="label">LinkedIn</label><input className="input-field" value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} placeholder="https://linkedin.com/in/..." /></div>
                <div><label className="label">GitHub</label><input className="input-field" value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} placeholder="https://github.com/..." /></div>
                <div><label className="label">Portfolio</label><input className="input-field" value={form.portfolio_url} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} placeholder="https://..." /></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="label">Strong Skills (comma separated)</label><input className="input-field" value={form.skills_strong} onChange={(e) => setForm({ ...form, skills_strong: e.target.value })} placeholder="React, Python, System Design" /></div>
                <div><label className="label">Mid-Level Skills</label><input className="input-field" value={form.skills_mid} onChange={(e) => setForm({ ...form, skills_mid: e.target.value })} placeholder="Docker, AWS, GraphQL" /></div>
                <div><label className="label">Skills to Improve</label><input className="input-field" value={form.skills_weak} onChange={(e) => setForm({ ...form, skills_weak: e.target.value })} placeholder="Kubernetes, Machine Learning" /></div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setEditing(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="btn-primary text-sm">
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {profile.profession && (
                <div>
                  <span className="section-title">Profession</span>
                  <p className="text-[var(--text-primary)] mt-1 font-medium">{profile.profession}</p>
                </div>
              )}
              {profile.last_company && (
                <div>
                  <span className="section-title">Last Company</span>
                  <p className="text-[var(--text-primary)] mt-1 font-medium">{profile.last_company}</p>
                </div>
              )}
              {profile.desired_role && (
                <div>
                  <span className="section-title">Desired Role</span>
                  <p className="text-[var(--text-primary)] mt-1 font-medium">{profile.desired_role}</p>
                </div>
              )}
              {profile.mobile_number && (
                <div>
                  <span className="section-title">Mobile Number</span>
                  <p className="text-[var(--text-primary)] mt-1">{profile.mobile_number}</p>
                </div>
              )}
              {profile.layoff_reason && (
                <div>
                  <span className="section-title">Situation</span>
                  <p className="text-[var(--text-secondary)] mt-1 text-sm leading-relaxed">{profile.layoff_reason}</p>
                </div>
              )}
              {(profile.linkedin_url || profile.github_url || profile.portfolio_url) && (
                <div>
                  <span className="section-title">Links</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">LinkedIn ↗</a>}
                    {profile.github_url && <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">GitHub ↗</a>}
                    {profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Portfolio ↗</a>}
                  </div>
                </div>
              )}
              {profile.skills && (
                <div>
                  <span className="section-title">Skills</span>
                  <div className="mt-3 space-y-3">
                    {profile.skills.strong?.length > 0 && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-xs font-bold text-[var(--success)] w-14 shrink-0">Strong</span>
                        {profile.skills.strong.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20 text-xs rounded-full font-medium">{s}</span>
                        ))}
                      </div>
                    )}
                    {profile.skills.mid?.length > 0 && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-xs font-bold text-[var(--accent)] w-14 shrink-0">Mid</span>
                        {profile.skills.mid.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20 text-xs rounded-full font-medium">{s}</span>
                        ))}
                      </div>
                    )}
                    {profile.skills.weak?.length > 0 && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="text-xs font-bold text-[var(--warning)] w-14 shrink-0">Improve</span>
                        {profile.skills.weak.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning)]/20 text-xs rounded-full font-medium">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div className="pt-4 border-t border-[var(--border-subtle)]">
                <span className="section-title">Interview Readiness</span>
                <div className="mt-2 flex items-center gap-2">
                  <span className={cn("w-2.5 h-2.5 rounded-full", profile.interview_ready ? "bg-[var(--success)]" : "bg-[var(--warning)]")} />
                  <span className="text-sm text-[var(--text-secondary)]">
                    {profile.interview_ready ? "Ready for interviews" : "Complete onboarding to become interview-ready"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
