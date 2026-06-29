"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function CandidateOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<"resume" | "layoff_proof" | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    education: [{ school: "", degree: "", year: new Date().getFullYear() }],
    past_roles: [{ company: "", title: "", duration: "", description: "" }],
    projects: [{ name: "", tech_stack: "", description: "", link: "" }],
    skills: { strong: "", mid: "", weak: "" },
    resume_url: "",
    layoff_proof_url: "",
  });

  const handleAdd = (field: string) => {
    const current = (form as any)[field];
    const empty = field === "education" ? { school: "", degree: "", year: new Date().getFullYear() }
      : field === "past_roles" ? { company: "", title: "", duration: "", description: "" }
      : { name: "", tech_stack: "", description: "", link: "" };
    setForm({ ...form, [field]: [...current, empty] });
  };

  const handleRemove = (field: string, idx: number) => {
    const current = (form as any)[field];
    setForm({ ...form, [field]: current.filter((_: any, i: number) => i !== idx) });
  };

  const handleChange = (field: string, idx: number, key: string, value: string) => {
    const current = [...(form as any)[field]];
    current[idx] = { ...current[idx], [key]: value };
    setForm({ ...form, [field]: current });
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const payload = {
        education: form.education.map(e => ({ ...e, year: Number(e.year) })),
        past_roles: form.past_roles,
        projects: form.projects.map(p => ({ ...p, tech_stack: p.tech_stack.split(",").map((s: string) => s.trim()) })),
        skills: {
          strong: form.skills.strong.split(",").map((s: string) => s.trim()).filter(Boolean),
          mid: form.skills.mid.split(",").map((s: string) => s.trim()).filter(Boolean),
          weak: form.skills.weak.split(",").map((s: string) => s.trim()).filter(Boolean),
        },
        resume_url: form.resume_url,
        layoff_proof_url: form.layoff_proof_url,
      };
      await api.onboarding(payload);
      router.push("/candidate/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file: File | undefined, kind: "resume" | "layoff_proof") => {
    if (!file) return;
    setUploading(kind);
    setError("");
    try {
      const uploaded = await api.uploadDocument(file, kind);
      setForm({
        ...form,
        [kind === "resume" ? "resume_url" : "layoff_proof_url"]: uploaded.url,
      });
    } catch (err: any) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(null);
    }
  };

  const inputClass = "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-2xl mx-auto px-6">
        <div className="bg-white p-8 rounded-xl shadow-sm">
          <div className="mb-8">
            <h1 className="text-2xl font-bold">Complete Your Profile</h1>
            <p className="text-gray-600">Step {step} of 5</p>
            <div className="w-full bg-gray-200 h-2 rounded-full mt-3">
              <div className="bg-amber-500 h-2 rounded-full transition-all" style={{ width: `${(step / 5) * 100}%` }} />
            </div>
          </div>

          {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Education</h2>
              {form.education.map((edu: any, i: number) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between">
                    <span className="font-medium">Entry {i + 1}</span>
                    {i > 0 && <button onClick={() => handleRemove("education", i)} className="text-red-500 text-sm">Remove</button>}
                  </div>
                  <div><label className={labelClass}>School</label><input className={inputClass} value={edu.school} onChange={e => handleChange("education", i, "school", e.target.value)} /></div>
                  <div><label className={labelClass}>Degree</label><input className={inputClass} value={edu.degree} onChange={e => handleChange("education", i, "degree", e.target.value)} /></div>
                  <div><label className={labelClass}>Year</label><input type="number" className={inputClass} value={edu.year} onChange={e => handleChange("education", i, "year", e.target.value)} /></div>
                </div>
              ))}
              <button onClick={() => handleAdd("education")} className="text-amber-600 text-sm font-medium">+ Add Education</button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Past Roles</h2>
              {form.past_roles.map((role: any, i: number) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between">
                    <span className="font-medium">Role {i + 1}</span>
                    {i > 0 && <button onClick={() => handleRemove("past_roles", i)} className="text-red-500 text-sm">Remove</button>}
                  </div>
                  <div><label className={labelClass}>Company</label><input className={inputClass} value={role.company} onChange={e => handleChange("past_roles", i, "company", e.target.value)} /></div>
                  <div><label className={labelClass}>Title</label><input className={inputClass} value={role.title} onChange={e => handleChange("past_roles", i, "title", e.target.value)} /></div>
                  <div><label className={labelClass}>Duration</label><input className={inputClass} placeholder="e.g., Jan 2020 - Dec 2023" value={role.duration} onChange={e => handleChange("past_roles", i, "duration", e.target.value)} /></div>
                  <div><label className={labelClass}>Description</label><textarea className={inputClass} rows={3} value={role.description} onChange={e => handleChange("past_roles", i, "description", e.target.value)} /></div>
                </div>
              ))}
              <button onClick={() => handleAdd("past_roles")} className="text-amber-600 text-sm font-medium">+ Add Role</button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Projects</h2>
              {form.projects.map((proj: any, i: number) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between">
                    <span className="font-medium">Project {i + 1}</span>
                    {i > 0 && <button onClick={() => handleRemove("projects", i)} className="text-red-500 text-sm">Remove</button>}
                  </div>
                  <div><label className={labelClass}>Name</label><input className={inputClass} value={proj.name} onChange={e => handleChange("projects", i, "name", e.target.value)} /></div>
                  <div><label className={labelClass}>Tech Stack (comma separated)</label><input className={inputClass} placeholder="React, Node.js, PostgreSQL" value={proj.tech_stack} onChange={e => handleChange("projects", i, "tech_stack", e.target.value)} /></div>
                  <div><label className={labelClass}>Description</label><textarea className={inputClass} rows={3} value={proj.description} onChange={e => handleChange("projects", i, "description", e.target.value)} /></div>
                  <div><label className={labelClass}>Link (optional)</label><input className={inputClass} placeholder="https://github.com/..." value={proj.link} onChange={e => handleChange("projects", i, "link", e.target.value)} /></div>
                </div>
              ))}
              <button onClick={() => handleAdd("projects")} className="text-amber-600 text-sm font-medium">+ Add Project</button>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Skill Self-Rating</h2>
              <p className="text-sm text-gray-600">Separate skills with commas. Be honest — this helps us tailor your interview.</p>
              <div><label className={labelClass}>Strong Skills</label><input className={inputClass} placeholder="React, Python, System Design" value={form.skills.strong} onChange={e => setForm({ ...form, skills: { ...form.skills, strong: e.target.value } })} /></div>
              <div><label className={labelClass}>Mid-Level Skills</label><input className={inputClass} placeholder="Docker, AWS, GraphQL" value={form.skills.mid} onChange={e => setForm({ ...form, skills: { ...form.skills, mid: e.target.value } })} /></div>
              <div><label className={labelClass}>Skills to Improve</label><input className={inputClass} placeholder="Kubernetes, Machine Learning" value={form.skills.weak} onChange={e => setForm({ ...form, skills: { ...form.skills, weak: e.target.value } })} /></div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Documents</h2>
              <div>
                <label className={labelClass}>Resume</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
                  className={inputClass}
                  onChange={e => handleUpload(e.target.files?.[0], "resume")}
                  disabled={uploading !== null}
                />
                {form.resume_url && <p className="text-xs text-green-700 mt-1">Resume uploaded</p>}
              </div>
              <div>
                <label className={labelClass}>Layoff Proof</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,image/png,image/jpeg,image/webp"
                  className={inputClass}
                  onChange={e => handleUpload(e.target.files?.[0], "layoff_proof")}
                  disabled={uploading !== null}
                />
                {form.layoff_proof_url && <p className="text-xs text-green-700 mt-1">Layoff proof uploaded</p>}
                <p className="text-xs text-gray-500 mt-1">We review manually to verify displaced professionals.</p>
              </div>
              {uploading && <p className="text-sm text-amber-700">Uploading {uploading === "resume" ? "resume" : "layoff proof"}...</p>}
            </div>
          )}

          <div className="flex justify-between mt-8">
            {step > 1 ? <button onClick={() => setStep(step - 1)} className="px-6 py-2 border rounded-lg hover:bg-gray-50">Back</button> : <div />}
            {step < 5 ? <button onClick={() => setStep(step + 1)} className="px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600">Next</button>
              : <button onClick={handleSubmit} disabled={loading || uploading !== null} className="px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50">{loading ? "Saving..." : "Complete & Start"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
