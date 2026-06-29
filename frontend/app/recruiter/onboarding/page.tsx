"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function RecruiterOnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState({ company_name: "", company_website: "", job_title: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.createRecruiterProfile(form.company_name, form.company_website, form.job_title);
      router.push("/recruiter/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-sm w-full max-w-md">
        <h1 className="text-2xl font-bold mb-2">Recruiter Profile</h1>
        <p className="text-gray-600 mb-6">Tell us about your company</p>
        {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label><input required className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Company Website (optional)</label><input className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500" value={form.company_website} onChange={e => setForm({ ...form, company_website: e.target.value })} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Your Job Title</label><input className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500" value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} /></div>
          <button type="submit" disabled={loading} className="w-full py-2 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600 disabled:opacity-50">{loading ? "Saving..." : "Continue to Dashboard"}</button>
        </form>
      </div>
    </div>
  );
}
