"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, logout } from "@/lib/api";

export default function CandidateDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboard().then(setData).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center">Error loading dashboard</div>;

  const profile = data.profile;
  const interviews = data.interviews || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="text-xl font-bold">Layoff Rescue</div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{profile?.name}</span>
          <button onClick={logout} className="text-sm text-red-600 hover:underline">Log out</button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Welcome back, {profile?.name || "Candidate"}</h1>
          <p className="text-gray-600">Your journey to your next role starts here.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500 mb-1">Interviews Completed</div>
            <div className="text-3xl font-bold">{data.interview_count}</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500 mb-1">Latest Score</div>
            <div className="text-3xl font-bold text-amber-600">{data.latest_score ?? "—"}/20</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm">
            <div className="text-sm text-gray-500 mb-1">Profile Status</div>
            <div className="text-lg font-bold text-green-600">{profile?.layoff_verified ? "Verified" : "Pending Verification"}</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm mb-8">
          <h2 className="font-bold text-lg mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-4">
            <Link href="/interview/new" className="px-6 py-3 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600">Start Voice Interview</Link>
            <Link href="/agent/chat" className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50">Talk to AI Agent</Link>
            <Link href="/candidate/profile" className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50">Edit Profile</Link>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="font-bold text-lg mb-4">Interview History</h2>
          {interviews.length === 0 ? (
            <p className="text-gray-500">No interviews yet. Start your first one above.</p>
          ) : (
            <div className="space-y-3">
              {interviews.map((i: any) => (
                <div key={i.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div>
                    <div className="font-medium">{i.type} Interview</div>
                    <div className="text-sm text-gray-500">{new Date(i.created_at).toLocaleDateString()} · {i.status}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    {i.overall_score !== undefined && <div className="text-xl font-bold text-amber-600">{i.overall_score}/20</div>}
                    <Link href={`/scorecard/${i.id}`} className="text-amber-600 text-sm font-medium hover:underline">View Scorecard</Link>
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
