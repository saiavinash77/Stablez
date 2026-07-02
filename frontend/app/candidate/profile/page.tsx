"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, logout } from "@/lib/api";

export default function CandidateProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState(false);

  // Edit form state
  const [form, setForm] = useState<any>({
    desired_role: "",
    layoff_reason: "",
    mobile_number: "",
    linkedin_url: "",
    github_url: "",
    portfolio_url: "",
    skills_strong: "",
    skills_mid: "",
    skills_weak: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const res = await api.getProfile();
      setProfile(res);
      setForm({
        desired_role: res.desired_role || "",
        layoff_reason: res.layoff_reason || "",
        mobile_number: res.mobile_number || "",
        linkedin_url: res.linkedin_url || "",
        github_url: res.github_url || "",
        portfolio_url: res.portfolio_url || "",
        skills_strong: (res.skills?.strong || []).join(", "),
        skills_mid: (res.skills?.mid || []).join(", "),
        skills_weak: (res.skills?.weak || []).join(", "),
      });
    } catch (err: any) {
      if (err.message?.includes("401")) {
        router.push("/login");
        return;
      }
      setError(err.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        desired_role: form.desired_role || undefined,
        layoff_reason: form.layoff_reason || undefined,
        mobile_number: form.mobile_number || undefined,
        linkedin_url: form.linkedin_url || undefined,
        github_url: form.github_url || undefined,
        portfolio_url: form.portfolio_url || undefined,
        skills: {
          strong: form.skills_strong.split(",").map((s: string) => s.trim()).filter(Boolean),
          mid: form.skills_mid.split(",").map((s: string) => s.trim()).filter(Boolean),
          weak: form.skills_weak.split(",").map((s: string) => s.trim()).filter(Boolean),
        },
      };
      await api.updateProfile(payload);
      setSuccess("Profile updated successfully!");
      setEditing(false);
      loadProfile();
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg font-semibold mb-4">Profile not found</p>
          <Link href="/candidate/dashboard" className="text-amber-500 hover:underline">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Navigation */}
      <nav className="bg-[#141420] border-b border-gray-800 px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <Link href="/candidate/dashboard" className="text-sm text-gray-400 hover:text-white flex items-center gap-2 transition-colors">
            ← Back to Dashboard
          </Link>
          <div className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            My Profile
          </div>
        </div>
        <button onClick={logout} className="text-sm text-red-400 hover:text-red-300 transition-colors">
          Log out
        </button>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Alerts */}
        {error && (
          <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl text-sm">
            {success}
          </div>
        )}

        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 shadow-xl mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">{profile.name}</h1>
              <p className="text-gray-400 text-sm">{profile.email}</p>
            </div>
            <button
              onClick={() => setEditing(!editing)}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black text-sm font-semibold rounded-xl transition-all"
            >
              {editing ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          {editing ? (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Desired Role</label>
                <input
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                  value={form.desired_role}
                  onChange={(e) => setForm({ ...form, desired_role: e.target.value })}
                  placeholder="e.g. Senior Frontend Engineer"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Mobile Number</label>
                <input
                  type="tel"
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                  value={form.mobile_number}
                  onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Layoff / Situation Context</label>
                <textarea
                  rows={3}
                  className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all resize-none"
                  value={form.layoff_reason}
                  onChange={(e) => setForm({ ...form, layoff_reason: e.target.value })}
                  placeholder="Briefly describe your situation..."
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">LinkedIn</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.linkedin_url}
                    onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">GitHub</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.github_url}
                    onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                    placeholder="https://github.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Portfolio</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.portfolio_url}
                    onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Strong Skills (comma separated)</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.skills_strong}
                    onChange={(e) => setForm({ ...form, skills_strong: e.target.value })}
                    placeholder="React, Python, System Design"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Mid-Level Skills</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.skills_mid}
                    onChange={(e) => setForm({ ...form, skills_mid: e.target.value })}
                    placeholder="Docker, AWS, GraphQL"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Skills to Improve</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={form.skills_weak}
                    onChange={(e) => setForm({ ...form, skills_weak: e.target.value })}
                    placeholder="Kubernetes, Machine Learning"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setEditing(false)}
                  className="px-6 py-2.5 border border-gray-800 hover:bg-gray-900 rounded-xl text-sm font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black text-sm font-semibold rounded-xl transition-all"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {profile.desired_role && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Desired Role</span>
                  <p className="text-white mt-1">{profile.desired_role}</p>
                </div>
              )}
              {profile.mobile_number && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Mobile Number</span>
                  <p className="text-white mt-1">{profile.mobile_number}</p>
                </div>
              )}
              {profile.layoff_reason && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Situation</span>
                  <p className="text-gray-300 mt-1 text-sm leading-relaxed">{profile.layoff_reason}</p>
                </div>
              )}
              {(profile.linkedin_url || profile.github_url || profile.portfolio_url) && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Links</span>
                  <div className="flex flex-wrap gap-3 mt-2">
                    {profile.linkedin_url && (
                      <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-sm text-gray-300 hover:text-white transition-colors">
                        LinkedIn ↗
                      </a>
                    )}
                    {profile.github_url && (
                      <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-sm text-gray-300 hover:text-white transition-colors">
                        GitHub ↗
                      </a>
                    )}
                    {profile.portfolio_url && (
                      <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-sm text-gray-300 hover:text-white transition-colors">
                        Portfolio ↗
                      </a>
                    )}
                  </div>
                </div>
              )}
              {profile.skills && (
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Skills</span>
                  <div className="mt-2 space-y-3">
                    {profile.skills.strong?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs font-bold text-green-400 w-16">Strong</span>
                        {profile.skills.strong.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-green-500/10 border border-green-500/20 text-green-400 text-xs rounded-full font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    {profile.skills.mid?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs font-bold text-amber-400 w-16">Mid</span>
                        {profile.skills.mid.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-full font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    {profile.skills.weak?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs font-bold text-red-400 w-16">Improve</span>
                        {profile.skills.weak.map((s: string, i: number) => (
                          <span key={i} className="px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-full font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div className="pt-4 border-t border-gray-800">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Interview Readiness</span>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${profile.interview_ready ? "bg-green-500" : "bg-amber-500"}`} />
                  <span className="text-sm text-gray-300">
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
