"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";

export default function ScorecardPage() {
  const params = useParams();
  const sessionId = params?.sessionId as string;
  const [scorecard, setScorecard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    api.getScorecard(sessionId).then(setScorecard).catch(console.error).finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading scorecard...</div>;
  if (!scorecard) return <div className="min-h-screen flex items-center justify-center">Scorecard not found</div>;

  const radarData = [
    { subject: "Accuracy", score: scorecard.scores?.accuracy || 0, fullMark: 5 },
    { subject: "Clarity", score: scorecard.scores?.clarity || 0, fullMark: 5 },
    { subject: "Problem Solving", score: scorecard.scores?.problem_solving || 0, fullMark: 5 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-3xl mx-auto px-6">
        <div className="bg-white p-8 rounded-xl shadow-sm">
          <h1 className="text-3xl font-bold mb-2">Your Interview Scorecard</h1>
          <p className="text-gray-600 mb-8">Transparent scoring. No black boxes.</p>

          <div className="flex items-center justify-center mb-8">
            <div className="text-center">
              <div className="text-6xl font-bold text-amber-500">{scorecard.overall_score}</div>
              <div className="text-gray-500">out of {scorecard.max_score}</div>
            </div>
          </div>

          <div className="h-64 mb-8">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="subject" />
                <PolarRadiusAxis domain={[0, 5]} />
                <Radar dataKey="score" stroke="#EF9F27" fill="#EF9F27" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="text-center p-4 bg-gray-50 rounded-lg"><div className="text-2xl font-bold">{scorecard.scores?.accuracy || 0}</div><div className="text-sm text-gray-500">Accuracy</div></div>
            <div className="text-center p-4 bg-gray-50 rounded-lg"><div className="text-2xl font-bold">{scorecard.scores?.clarity || 0}</div><div className="text-sm text-gray-500">Clarity</div></div>
            <div className="text-center p-4 bg-gray-50 rounded-lg"><div className="text-2xl font-bold">{scorecard.scores?.problem_solving || 0}</div><div className="text-sm text-gray-500">Problem Solving</div></div>
          </div>

          <div className="mb-8">
            <h2 className="font-bold text-lg mb-3">Strengths</h2>
            <div className="flex flex-wrap gap-2">
              {scorecard.strengths?.map((s: string, i: number) => (
                <span key={i} className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">{s}</span>
              ))}
            </div>
          </div>

          <div className="mb-8">
            <h2 className="font-bold text-lg mb-3">Areas to Improve</h2>
            <div className="flex flex-wrap gap-2">
              {scorecard.weaknesses?.map((w: string, i: number) => (
                <span key={i} className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">{w}</span>
              ))}
            </div>
          </div>

          {scorecard.recommended_role_fit && (
            <div className="mb-8 p-4 bg-blue-50 rounded-lg">
              <div className="text-sm text-blue-600 font-medium">Recommended Role Fit</div>
              <div className="text-lg font-bold text-blue-800">{scorecard.recommended_role_fit}</div>
            </div>
          )}

          <div className="mb-8">
            <h2 className="font-bold text-lg mb-3">Next Steps</h2>
            <ul className="space-y-2">
              {scorecard.suggested_improvements?.map((s: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-gray-700"><span className="text-amber-500 mt-0.5">→</span>{s}</li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-lg mb-3">Transcript</h2>
            <div className="space-y-4">
              {scorecard.transcript?.map((t: any, i: number) => (
                <div key={i} className={`p-4 rounded-lg ${t.role === "ai" ? "bg-gray-50" : "bg-amber-50"}`}>
                  <div className="text-xs text-gray-500 mb-1 font-medium uppercase">{t.role}</div>
                  <div className="text-gray-800">{t.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
