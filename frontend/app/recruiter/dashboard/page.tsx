"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, logout } from "@/lib/api";

export default function RecruiterDashboardPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [search, setSearch] = useState({ skills: "", min_score: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCandidates();
    loadShortlist();
    loadAnalytics();
  }, []);

  const loadCandidates = async () => {
    try {
      const res = await api.searchCandidates({
        skills: search.skills || undefined,
        min_score: search.min_score ? Number(search.min_score) : undefined,
      });
      setCandidates(res.items || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const loadShortlist = async () => {
    try { const res = await api.getShortlist(); setShortlist(res.items || []); } catch (err) { console.error(err); }
  };

  const loadAnalytics = async () => {
    try { const res = await api.getAnalytics(); setAnalytics(res); } catch (err) { console.error(err); }
  };

  const handleShortlist = async (candidateId: string) => {
    try { await api.addToShortlist(candidateId); loadShortlist(); } catch (err) { console.error(err); }
  };

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); loadCandidates(); };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="text-xl font-bold">Layoff Rescue <span className="text-sm font-normal text-gray-500">Recruiter</span></div>
        <button onClick={logout} className="text-sm text-red-600 hover:underline">Log out</button>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm"><div className="text-sm text-gray-500">Candidates Viewed</div><div className="text-2xl font-bold">{analytics?.candidates_viewed || 0}</div></div>
          <div className="bg-white p-6 rounded-xl shadow-sm"><div className="text-sm text-gray-500">Shortlisted</div><div className="text-2xl font-bold">{analytics?.shortlists_created || 0}</div></div>
          <div className="bg-white p-6 rounded-xl shadow-sm"><div className="text-sm text-gray-500">Interviews Sent</div><div className="text-2xl font-bold">{analytics?.interviews_sent || 0}</div></div>
          <div className="bg-white p-6 rounded-xl shadow-sm"><div className="text-sm text-gray-500">Response Rate</div><div className="text-2xl font-bold">{analytics?.response_rate ? analytics.response_rate.toFixed(1) : 0}%</div></div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm mb-8">
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
            <input className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 flex-1 min-w-[200px]" placeholder="Search skills (e.g., React, Python)" value={search.skills} onChange={e => setSearch({ ...search, skills: e.target.value })} />
            <input type="number" className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 w-32" placeholder="Min score" value={search.min_score} onChange={e => setSearch({ ...search, min_score: e.target.value })} />
            <button type="submit" className="px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600">Search</button>
          </form>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm mb-8">
          <h2 className="font-bold text-lg mb-4">Verified Candidates</h2>
          {candidates.length === 0 ? (
            <p className="text-gray-500">No candidates match your search.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead><tr className="border-b"><th className="pb-3">Name</th><th className="pb-3">Score</th><th className="pb-3">Skills</th><th className="pb-3">Actions</th></tr></thead>
                <tbody>
                  {candidates.map((c: any) => (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-4"><div className="font-medium">{c.name}</div><div className="text-sm text-gray-500">{c.email}</div></td>
                      <td className="py-4"><span className="text-amber-600 font-bold">{c.overall_score ?? "—"}/20</span></td>
                      <td className="py-4"><div className="flex flex-wrap gap-1">{(c.skills?.strong || []).slice(0, 3).map((s: string) => (<span key={s} className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">{s}</span>))}</div></td>
                      <td className="py-4"><div className="flex gap-2"><Link href={`/recruiter/candidates/${c.user_id}`} className="text-sm text-amber-600 hover:underline">View</Link><button onClick={() => handleShortlist(c.user_id)} className="text-sm text-blue-600 hover:underline">Shortlist</button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="font-bold text-lg mb-4">My Shortlist</h2>
          {shortlist.length === 0 ? (
            <p className="text-gray-500">No candidates shortlisted yet.</p>
          ) : (
            <div className="space-y-3">
              {shortlist.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div><div className="font-medium">{s.candidate_name}</div><div className="text-sm text-gray-500">Score: {s.candidate_score ?? "—"}/20 · Status: {s.status}</div></div>
                  <button onClick={() => api.sendInvite(s.candidate_id)} className="px-4 py-2 bg-amber-500 text-white text-sm rounded-lg hover:bg-amber-600">Send Interview</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
