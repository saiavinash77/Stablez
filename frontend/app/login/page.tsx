"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.login(form.email, form.password);
      localStorage.setItem("access_token", res.access_token);
      localStorage.setItem("user_id", res.user_id);
      localStorage.setItem("user_role", res.role);
      if (res.role === "candidate") {
        // Check if candidate has completed onboarding
        try {
          const dashboardRes = await api.getDashboard();
          if (!dashboardRes.profile) {
            router.push("/onboard");
          } else {
            router.push("/candidate/dashboard");
          }
        } catch (err: any) {
          router.push("/onboard");
        }
      } else {
        router.push("/recruiter/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.16),_transparent_30%),linear-gradient(135deg,_#fff7ed_0%,_#fff_100%)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid lg:grid-cols-[0.95fr_1.05fr] gap-6">
        <div className="bg-white/90 backdrop-blur border border-gray-200 rounded-2xl p-8 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">S</div>
          <p className="text-sm uppercase tracking-[0.2em] text-amber-600 font-semibold mt-5">Welcome back</p>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">Sign in to continue your momentum.</h1>
          <p className="text-gray-600 mt-3 leading-relaxed">Pick up where you left off: interviews, scorecards, communities, and hiring conversations.</p>
          <div className="mt-6 rounded-xl border border-gray-200 p-4 text-sm text-gray-600">
            <div className="font-semibold text-gray-900 mb-2">What you can do next</div>
            <ul className="space-y-2">
              <li>• Continue your profile journey</li>
              <li>• Review your latest interview score</li>
              <li>• Explore communities and recruiter opportunities</li>
            </ul>
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-8 shadow-xl">
          {error && <div className="bg-red-500/10 border border-red-400/40 text-red-200 p-3 rounded-lg mb-4 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Email</label>
              <input
                type="email" required
                className="w-full px-3 py-2.5 border border-white/10 rounded-lg bg-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                placeholder="alex@email.com"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">Password</label>
              <input
                type="password" required
                className="w-full px-3 py-2.5 border border-white/10 rounded-lg bg-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full py-2.5 bg-amber-500 text-slate-950 rounded-lg font-semibold hover:bg-amber-400 disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-400 mt-4">
            No account? <a href="/register" className="text-amber-400 hover:underline">Create one</a>
          </p>
        </div>
      </div>
    </div>
  );
}
