"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function InterviewPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params?.sessionId as string;

  const [session, setSession] = useState<any>(null);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    if (sessionId === "live") {
      api.startInterview("generalist").then(s => {
        setSession(s);
        const q = s.questions?.find((q: any) => !q.answer_text);
        setCurrentQuestion(q || s.questions?.[s.questions.length - 1]);
      }).catch(console.error);
    } else {
      api.getInterview(sessionId).then(s => {
        setSession(s);
        const q = s.questions?.find((q: any) => !q.answer_text);
        setCurrentQuestion(q || s.questions?.[s.questions.length - 1]);
      }).catch(console.error);
    }
  }, [sessionId]);

  const handleSubmit = async () => {
    if (!currentQuestion || !answer.trim()) return;
    setEvaluating(true);
    try {
      const updated = await api.submitAnswer(session.id, currentQuestion.id, answer);
      setSession(updated);
      setAnswer("");
      const nextQ = updated.questions?.find((q: any) => !q.answer_text);
      if (nextQ) {
        setCurrentQuestion(nextQ);
      } else {
        router.push(`/scorecard/${session.id}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEvaluating(false);
    }
  };

  if (!session) return <div className="min-h-screen flex items-center justify-center">Loading interview...</div>;

  const isComplete = session.status === "completed";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">AI Interview</h1>
          <p className="text-sm text-gray-500">{session.type} · Question {session.questions?.length || 1} of 5</p>
        </div>
        <div className="text-sm text-gray-500">{isComplete ? "Completed" : "In Progress"}</div>
      </div>

      <div className="flex-1 max-w-3xl mx-auto w-full px-6 py-8">
        {isComplete ? (
          <div className="text-center py-20">
            <div className="text-4xl mb-4">✅</div>
            <h2 className="text-2xl font-bold mb-2">Interview Complete!</h2>
            <p className="text-gray-600 mb-6">Your scorecard is ready.</p>
            <button onClick={() => router.push(`/scorecard/${session.id}`)} className="px-6 py-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600">View Scorecard</button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-sm text-gray-500 mb-2">Question {currentQuestion?.order || 1}</div>
              <div className="text-lg font-medium">{currentQuestion?.question_text}</div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm">
              <label className="block text-sm font-medium text-gray-700 mb-2">Your Answer</label>
              <textarea className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[200px]" placeholder="Type your answer here..." value={answer} onChange={e => setAnswer(e.target.value)} disabled={evaluating} />
              <div className="flex justify-between mt-4">
                <div className="text-sm text-gray-500">{answer.length} characters</div>
                <button onClick={handleSubmit} disabled={evaluating || answer.length < 10} className="px-6 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50">{evaluating ? "AI is evaluating..." : "Submit Answer"}</button>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm">
              <div className="flex items-center gap-2">
                {session.questions?.map((q: any, idx: number) => (
                  <div key={idx} className={`flex-1 h-2 rounded-full ${q.answer_text ? "bg-green-500" : q.id === currentQuestion?.id ? "bg-amber-500" : "bg-gray-200"}`} />
                ))}
                {Array.from({ length: 5 - (session.questions?.length || 0) }).map((_, idx) => (
                  <div key={idx} className="flex-1 h-2 rounded-full bg-gray-200" />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
