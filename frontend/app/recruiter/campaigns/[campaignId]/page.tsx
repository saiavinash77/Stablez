"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function RecruiterCampaignDetailPage() {
  const params = useParams();
  const campaignId = params?.campaignId as string;

  const [campaign, setCampaign] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!campaignId) return;
    loadCampaignDetails();
  }, [campaignId]);

  const loadCampaignDetails = async () => {
    try {
      const res = await api.getCampaign(campaignId);
      setCampaign(res.campaign);
      setLeaderboard(res.leaderboard || []);
    } catch (err: any) {
      setError(err.message || "Failed to load campaign details");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading campaign details...</p>
        </div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg font-semibold mb-4">{error || "Campaign not found"}</p>
          <Link href="/recruiter/campaigns" className="text-amber-500 hover:underline">
            ← Back to Campaigns
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-10 px-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Back Link */}
        <Link href="/recruiter/campaigns" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8 transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          Back to Campaigns
        </Link>

        {/* Campaign Info Card */}
        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 mb-8 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-800">
            <div>
              <h1 className="text-3xl font-bold mb-2">{campaign.title}</h1>
              <div className="flex flex-wrap gap-2 items-center text-sm text-gray-400">
                <span className="font-semibold text-gray-300">{campaign.agent_domain}</span>
                <span className="text-gray-600">•</span>
                <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded text-xs font-semibold">
                  {campaign.agent_persona}
                </span>
              </div>
            </div>
            
            <div className="text-right text-xs text-gray-500">
              Created {new Date(campaign.created_at).toLocaleDateString()}
            </div>
          </div>

          {campaign.custom_instructions && (
            <div className="py-6 border-b border-gray-800">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                Custom Vetting Instructions (Hidden from Candidate)
              </h3>
              <p className="text-gray-300 text-sm leading-relaxed bg-[#0a0a0a]/30 p-4 rounded-xl border border-gray-900">
                {campaign.custom_instructions}
              </p>
            </div>
          )}

          {campaign.focus_skills?.length > 0 && (
            <div className="pt-6">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                Focus Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {campaign.focus_skills.map((s: string, i: number) => (
                  <span key={i} className="px-3 py-1 bg-gray-900 border border-gray-800 text-gray-400 text-xs rounded-full font-medium">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Leaderboard Section */}
        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 shadow-xl">
          <h2 className="text-xl font-bold mb-6">Candidate Leaderboard</h2>
          
          {leaderboard.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              No candidates have been invited to this campaign yet. Go to candidate search to invite talent.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 text-xs font-bold uppercase tracking-wider text-gray-500">
                    <th className="pb-4">Candidate</th>
                    <th className="pb-4">Status</th>
                    <th className="pb-4 text-right">Overall Score</th>
                    <th className="pb-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-850">
                  {leaderboard.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.01]">
                      <td className="py-4">
                        <div className="font-semibold text-white">{c.candidate_name}</div>
                        <div className="text-xs text-gray-500">{c.candidate_email}</div>
                      </td>
                      
                      <td className="py-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                            c.status === "completed"
                              ? "bg-green-500/10 border-green-500/20 text-green-400"
                              : c.status === "in_progress"
                              ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                              : "bg-gray-900 border-gray-850 text-gray-400"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>

                      <td className="py-4 text-right">
                        {c.overall_score !== null && c.overall_score !== undefined ? (
                          <span className="text-lg font-bold text-amber-500">
                            {c.overall_score}/20
                          </span>
                        ) : (
                          <span className="text-sm text-gray-600">—</span>
                        )}
                      </td>

                      <td className="py-4 text-right">
                        {c.status === "completed" ? (
                          <Link
                            href={`/scorecard/${c.id}`}
                            className="inline-block px-4 py-1.5 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 text-amber-500 text-xs font-semibold rounded-lg transition-all"
                          >
                            View Scorecard
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-500 font-medium">Awaiting voice answers</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
