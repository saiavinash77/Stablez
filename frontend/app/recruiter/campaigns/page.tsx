"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

// 8 Domains and 56 Sub-specialties Taxonomy
const TAXONOMY: { [key: string]: string[] } = {
  "Generative AI Engineering": [
    "GenAI Application Developer",
    "LLM Fine-Tuning Engineer",
    "Prompt Engineer",
    "Vector Database Engineer",
    "RAG Systems Architect",
    "AI Agent Developer",
    "AI Safety & Alignment Engineer"
  ],
  "Machine Learning Engineering": [
    "Core ML Engineer",
    "MLOps Engineer",
    "Computer Vision Engineer",
    "NLP Engineer",
    "Deep Learning Researcher",
    "Recommendation Systems Engineer",
    "Speech Recognition Engineer"
  ],
  "DevOps & Cloud Engineering": [
    "CI/CD Pipeline Engineer",
    "Cloud Infrastructure Architect",
    "Site Reliability Engineer (SRE)",
    "DevSecOps Engineer",
    "Kubernetes / Container Specialist",
    "Platform Engineer",
    "Release Manager"
  ],
  "Data Engineering": [
    "ETL Developer",
    "Data Pipeline Engineer",
    "Big Data Engineer",
    "Data Warehouse Architect",
    "Database Administrator (DBA)",
    "Metadata / Data Governance Specialist",
    "Analytics Engineer"
  ],
  "Data Analyst": [
    "Business Intelligence (BI) Analyst",
    "Product Data Analyst",
    "Marketing Analyst",
    "Operations Analyst",
    "Quantitative Analyst (\"Quant\")",
    "Data Storyteller",
    "Fraud Analyst"
  ],
  "UI/UX & Frontend Design": [
    "UI/UX Engineer",
    "UX Researcher",
    "Interaction Designer",
    "Information Architect",
    "Design Systems Lead",
    "Accessibility (a11y) Specialist",
    "Product Designer"
  ],
  "Fintech Specialist": [
    "Payment Gateway Engineer",
    "Blockchain / Smart Contract Developer",
    "Core Banking Systems Developer",
    "Risk Management Systems Developer",
    "Algorithmic Trading Engineer",
    "Regulatory Tech (RegTech) Specialist",
    "Digital Wallet Architect"
  ],
  "Technical Sales & Business": [
    "Solutions Engineer / Sales Engineer",
    "Technical Account Manager (TAM)",
    "SaaS Account Executive",
    "Business Development Representative (BDR)",
    "Customer Success Manager (CSM)",
    "Pre-Sales Consultant",
    "Channel Partner Manager"
  ]
};

export default function RecruiterCampaignsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [selectedPersona, setSelectedPersona] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");
  const [focusSkillsInput, setFocusSkillsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    try {
      const res = await api.listCampaigns();
      setCampaigns(res.items || []);
    } catch (err) {
      console.error("Failed to load campaigns", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !selectedDomain || !selectedPersona) {
      alert("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    const skills = focusSkillsInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    try {
      await api.createCampaign(title, selectedDomain, selectedPersona, customInstructions, skills);
      setShowModal(false);
      // Reset form
      setTitle("");
      setSelectedDomain("");
      setSelectedPersona("");
      setCustomInstructions("");
      setFocusSkillsInput("");
      loadCampaigns();
    } catch (err: any) {
      alert(err.message || "Failed to create campaign");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-10 px-6">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/recruiter/dashboard" className="text-sm text-gray-400 hover:text-white flex items-center gap-2 mb-2 transition-colors">
              ← Back to Dashboard
            </Link>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Job Campaigns
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Configure specialized AI Interviewer Agents and monitor candidates.
            </p>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-xl shadow-lg transition-all"
          >
            + Create Campaign
          </button>
        </div>

        {/* Campaigns List */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="bg-[#141420] border border-gray-800 rounded-2xl p-12 text-center">
            <div className="text-4xl mb-4">🤖</div>
            <h3 className="text-lg font-bold mb-2">No Campaigns Yet</h3>
            <p className="text-gray-500 text-sm max-w-md mx-auto mb-6">
              Create a campaign, choose a specialized AI persona, and invite candidates to begin automated vetting.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-500 hover:bg-amber-500/20 text-sm font-semibold rounded-xl transition-all"
            >
              Set Up Your First Campaign
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaigns.map((c) => (
              <div key={c.id} className="bg-[#141420] border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-all flex flex-col justify-between shadow-xl">
                <div>
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <h3 className="text-xl font-bold truncate">{c.title}</h3>
                    <span className="text-[11px] px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold uppercase tracking-wider rounded-md shrink-0">
                      {c.agent_persona}
                    </span>
                  </div>
                  
                  <p className="text-xs text-gray-400 mb-2 font-semibold uppercase tracking-wider">
                    Domain: {c.agent_domain}
                  </p>

                  {c.custom_instructions && (
                    <p className="text-gray-400 text-xs line-clamp-2 bg-[#0a0a0a]/50 p-3 rounded-lg border border-gray-900 mb-4">
                      {c.custom_instructions}
                    </p>
                  )}

                  {c.focus_skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {c.focus_skills.map((s: string, i: number) => (
                        <span key={i} className="text-[11px] px-2.5 py-0.5 bg-gray-900 border border-gray-800 text-gray-400 rounded-full">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-800">
                  <span className="text-xs text-gray-500">
                    Created {new Date(c.created_at).toLocaleDateString()}
                  </span>
                  <Link
                    href={`/recruiter/campaigns/${c.id}`}
                    className="text-sm text-amber-500 hover:underline font-semibold"
                  >
                    Open Campaign →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Campaign Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 z-50">
            <div className="bg-[#141420] border border-gray-850 w-full max-w-lg rounded-2xl p-8 shadow-2xl animate-fade-in relative">
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>

              <h2 className="text-2xl font-bold mb-2">Create Vetting Campaign</h2>
              <p className="text-gray-500 text-xs mb-6">
                Define the job details and choose the AI specialist to conduct the voice interview.
              </p>

              <form onSubmit={handleCreateCampaign} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    placeholder="e.g. Senior RAG Architect Vetting"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                {/* Step 1: Select Domain */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Technology / Business Domain *
                  </label>
                  <select
                    required
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    value={selectedDomain}
                    onChange={(e) => {
                      setSelectedDomain(e.target.value);
                      setSelectedPersona(""); // reset persona selection
                    }}
                  >
                    <option value="">-- Select Domain --</option>
                    {Object.keys(TAXONOMY).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Step 2: Select Sub-specialty/Persona */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                    AI Interviewer Persona *
                  </label>
                  <select
                    required
                    disabled={!selectedDomain}
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all disabled:opacity-50"
                    value={selectedPersona}
                    onChange={(e) => setSelectedPersona(e.target.value)}
                  >
                    <option value="">-- Select Persona --</option>
                    {selectedDomain &&
                      TAXONOMY[selectedDomain].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Focus Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all"
                    placeholder="e.g. PyTorch, Vector Search, LangChain"
                    value={focusSkillsInput}
                    onChange={(e) => setFocusSkillsInput(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                    Custom Vetting Instructions (Hidden from candidate)
                  </label>
                  <textarea
                    rows={4}
                    className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all resize-none"
                    placeholder="Focus the interview on scaling vector databases and prompt evaluation..."
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-3 border border-gray-800 hover:bg-gray-900 rounded-xl text-sm font-semibold transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-xl text-sm transition-all disabled:opacity-50"
                  >
                    {submitting ? "Creating..." : "Create Campaign"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
