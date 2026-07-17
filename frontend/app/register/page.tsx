"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get("role") || "candidate";

  const [form, setForm] = useState({ email: "", password: "", name: "", role: defaultRole });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState(defaultRole);

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.register(form.email, form.password, form.name, form.role);
      localStorage.setItem("access_token", res.access_token);
      localStorage.setItem("user_id", res.user_id);
      localStorage.setItem("user_role", res.role);
      console.log("Registration successful, role:", res.role);
      if (res.role === "candidate") {
        console.log("Redirecting to /onboard");
        router.push("/onboard");
      } else {
        console.log("Redirecting to /recruiter/onboarding");
        router.push("/recruiter/onboarding");
      }
    } catch (err: any) {
      console.error("Registration error:", err);
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRolePick = (role: string) => {
    setSelectedRole(role);
    setForm({ ...form, role });
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.12),_transparent_35%),linear-gradient(135deg,_#fff7ed_0%,_#fff_100%)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid lg:grid-cols-[1.05fr_0.95fr] gap-6">
        <div className="bg-white/90 backdrop-blur border border-gray-200 rounded-2xl p-8 shadow-sm">
          <p className="text-sm uppercase tracking-[0.2em] text-amber-600 font-semibold">A new kind of onboarding</p>
          <h1 className="text-3xl font-bold text-gray-900 mt-3">Create a profile that tells people what you can do.</h1>
          <p className="text-gray-600 mt-3 leading-relaxed">Candidates build proof and visibility. Recruiters discover signal early. The experience is meant to feel human, clear, and momentum-driven.</p>

          <div className="mt-6 space-y-3">
            <div className="rounded-xl border border-gray-200 p-4">
              <div className="font-semibold text-gray-900">For candidates</div>
              <p className="text-sm text-gray-600 mt-1">Share your story, take a guided interview, and turn your experience into a transparent scorecard.</p>
            </div>
            <div className="rounded-xl border border-gray-200 p-4">
              <div className="font-semibold text-gray-900">For recruiters</div>
              <p className="text-sm text-gray-600 mt-1">Discover stronger matches, shortlist talent quickly, and invite people into focused hiring journeys.</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-8 shadow-lg">
          <div className="flex gap-3 mb-6">
            <button
              type="button"
              onClick={() => handleRolePick("candidate")}
              className={`flex-1 rounded-xl border px-4 py-3 text-left transition ${selectedRole === "candidate" ? "border-amber-400 bg-white/10" : "border-white/10 bg-white/5"}`}
            >
              <div className="font-semibold">I’m looking for work</div>
              <div className="text-sm text-slate-300 mt-1">Build a profile and get matched.</div>
            </button>
            <button
              type="button"
              onClick={() => handleRolePick("recruiter")}
              className={`flex-1 rounded-xl border px-4 py-3 text-left transition ${selectedRole === "recruiter" ? "border-amber-400 bg-white/10" : "border-white/10 bg-white/5"}`}
            >
              <div className="font-semibold">I’m hiring</div>
              <div className="text-sm text-slate-300 mt-1">Find and evaluate talent faster.</div>
            </button>
          </div>

          {error && <div className="bg-red-500/10 border border-red-400/40 text-red-200 p-3 rounded-lg mb-4 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Full Name</label>
              <input
                type="text" required
                className="w-full px-3 py-2 border border-white/10 rounded-lg bg-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="Alex Morgan"
                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Email</label>
              <input
                type="email" required
                className="w-full px-3 py-2 border border-white/10 rounded-lg bg-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="alex@email.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Password</label>
              <input
                type="password" required
                className="w-full px-3 py-2 border border-white/10 rounded-lg bg-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full py-2.5 bg-amber-500 text-slate-950 rounded-lg font-semibold hover:bg-amber-400 disabled:opacity-50"
            >
              {loading ? "Creating..." : `Create ${selectedRole === "candidate" ? "Candidate" : "Recruiter"} Account`}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-4">
            Already have an account? <a href="/login" className="text-amber-400 hover:underline">Log in</a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
