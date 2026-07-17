"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, isLoggedIn } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PageLoader } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Search, Plus, Users, Loader2, X, ArrowLeft } from "lucide-react";

export default function CommunitiesPage() {
  const router = useRouter();
  const [communities, setCommunities] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", description: "", skillTags: "" });

  useEffect(() => {
    if (!isLoggedIn()) { router.push("/login"); return; }
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [all, sug] = await Promise.all([api.listCommunities(), api.suggestCommunities()]);
      setCommunities(all.items || []);
      setSuggestions(sug.items || []);
    } catch (err) { console.error("Load error:", err); }
    finally { setLoading(false); }
  };

  const handleSearch = async (query?: string) => {
    try {
      const res = await api.listCommunities((query !== undefined ? query : search) || undefined);
      setCommunities(res.items || []);
    } catch (err) { console.error("Search error:", err); }
  };

  const handleJoin = async (id: string) => { try { await api.joinCommunity(id); loadAll(); } catch (err: any) { alert(err.message || "Failed to join"); } };
  const handleLeave = async (id: string) => { try { await api.leaveCommunity(id); loadAll(); } catch (err: any) { alert(err.message || "Failed to leave"); } };

  const handleCreate = async () => {
    if (!createForm.name.trim() || !createForm.description.trim()) return;
    setCreating(true);
    try {
      await api.createCommunity(createForm.name.trim(), createForm.description.trim(), createForm.skillTags.split(",").map((s) => s.trim()).filter(Boolean));
      setShowCreate(false);
      setCreateForm({ name: "", description: "", skillTags: "" });
      loadAll();
    } catch (err: any) { alert(err.message || "Failed to create community"); }
    finally { setCreating(false); }
  };

  const myCommunities = communities.filter((c) => c.is_member);
  const otherCommunities = communities.filter((c) => !c.is_member);

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/candidate/feed" className="btn-ghost text-xs">
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Feed
              </Link>
            </div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Communities</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">Join role-based communities and connect with fellow professionals.</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            Create
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
            <input
              type="text"
              className="input-field pl-10"
              placeholder="Search communities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
          </div>
          <button onClick={() => handleSearch()} className="btn-secondary text-sm">
            Search
          </button>
          {search && (
            <button onClick={() => { setSearch(""); handleSearch(""); }} className="p-2.5 hover:bg-[var(--bg-surface-raised)] rounded-xl transition-colors">
              <X className="w-4 h-4 text-[var(--text-tertiary)]" />
            </button>
          )}
        </div>

        {/* My Communities */}
        {myCommunities.length > 0 && (
          <div className="mb-10">
            <h2 className="section-title mb-4 flex items-center gap-2">
              <Users className="w-4 h-4" /> Your Communities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myCommunities.map((c) => (
                <div key={c.id} className="surface-card p-5 hover:border-[var(--border-default)] transition-all group">
                  <Link href={`/candidate/communities/${c.id}`}>
                    <h3 className="font-bold text-lg mb-1 text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">{c.name}</h3>
                  </Link>
                  <p className="text-[var(--text-secondary)] text-sm mb-4 line-clamp-2">{c.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap gap-1.5">
                      {c.skill_tags?.slice(0, 3).map((tag: string, i: number) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-tertiary)] rounded-full">{tag}</span>
                      ))}
                      {c.skill_tags?.length > 3 && (
                        <span className="text-[10px] px-2 py-0.5 text-[var(--text-tertiary)]">+{c.skill_tags.length - 3}</span>
                      )}
                    </div>
                    <button onClick={() => handleLeave(c.id)} className="btn-ghost text-xs">
                      Leave
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggested */}
        {suggestions.length > 0 && (
          <div className="mb-10">
            <h2 className="section-title mb-4">Suggested for You</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suggestions.map((c) => (
                <div key={c.id} className="surface-card p-5 hover:border-[var(--border-default)] transition-all">
                  <h3 className="font-bold text-lg mb-1 text-[var(--text-primary)]">{c.name}</h3>
                  <p className="text-[var(--text-secondary)] text-sm mb-4 line-clamp-2">{c.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-[var(--text-tertiary)]">{c.member_count} members</div>
                    <button onClick={() => handleJoin(c.id)} className="btn-primary text-xs px-3 py-1.5">
                      Join
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All Other */}
        {otherCommunities.length > 0 && (
          <div>
            <h2 className="section-title mb-4">All Communities</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {otherCommunities.map((c) => (
                <div key={c.id} className="surface-card p-5 hover:border-[var(--border-default)] transition-all">
                  <h3 className="font-bold text-lg mb-1 text-[var(--text-primary)]">{c.name}</h3>
                  <p className="text-[var(--text-secondary)] text-sm mb-4 line-clamp-2">{c.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-[var(--text-tertiary)]">{c.member_count} members</div>
                    <button onClick={() => handleJoin(c.id)} className="btn-primary text-xs px-3 py-1.5">
                      Join
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {myCommunities.length === 0 && otherCommunities.length === 0 && suggestions.length === 0 && (
          <EmptyState
            icon="users"
            title="No communities found"
            description="Be the first to create one and bring people together!"
            action={
              <button onClick={() => setShowCreate(true)} className="btn-primary text-sm">
                <Plus className="w-4 h-4" />
                Create Community
              </button>
            }
          />
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="surface-card p-6 w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Create Community</h3>
              <button onClick={() => setShowCreate(false)} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Name</label>
                <input className="input-field" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder="e.g. Frontend Developers" />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea rows={3} className="input-field resize-none" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} placeholder="What is this community about?" />
              </div>
              <div>
                <label className="label">Skill Tags (comma separated)</label>
                <input className="input-field" value={createForm.skillTags} onChange={(e) => setCreateForm({ ...createForm, skillTags: e.target.value })} placeholder="react, typescript, nextjs" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setShowCreate(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={handleCreate} disabled={creating || !createForm.name.trim() || !createForm.description.trim()} className="btn-primary text-sm">
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
