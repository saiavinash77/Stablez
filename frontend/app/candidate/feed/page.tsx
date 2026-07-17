"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, logout, isLoggedIn } from "@/lib/api";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageLoader } from "@/components/ui/Skeleton";
import {
  Heart,
  MessageCircle,
  Send,
  Users,
  Compass,
  Loader2,
  TrendingUp,
  Hash,
  Bookmark,
  Share2,
  Plus,
} from "lucide-react";

export default function FeedPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [commenting, setCommenting] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [newPostContent, setNewPostContent] = useState("");
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [myCommunities, setMyCommunities] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"feed" | "trending">("feed");

  useEffect(() => {
    if (!isLoggedIn()) { router.push("/login"); return; }
    loadFeed();
    loadSuggestions();
    loadMyCommunities();
    api.me().then(setUser).catch(() => {});
  }, []);

  const loadFeed = async () => {
    try { const res = await api.getFeed(); setPosts(res.items || []); }
    catch (err) { console.error("Feed load error:", err); }
    finally { setLoading(false); }
  };

  const loadSuggestions = async () => {
    try { const res = await api.suggestCommunities(); setSuggestions(res.items || []); }
    catch (err) { console.error("Suggestions error:", err); }
  };

  const loadMyCommunities = async () => {
    try { const res = await api.listCommunities(); setMyCommunities(res.items.filter((c: any) => c.is_member) || []); }
    catch (err) { console.error("Communities error:", err); }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim() || !selectedCommunity) return;
    setPosting(true);
    try {
      await api.createPost(selectedCommunity, newPostContent.trim());
      setNewPostContent("");
      setSelectedCommunity("");
      loadFeed();
    } catch (err: any) { alert(err.message || "Failed to post"); }
    finally { setPosting(false); }
  };

  const handleLike = async (postId: string) => {
    try { await api.toggleLike(postId); loadFeed(); }
    catch (err) { console.error("Like error:", err); }
  };

  const handleComment = async (postId: string) => {
    if (!commentText.trim()) return;
    setCommenting(postId);
    try { await api.addComment(postId, commentText.trim()); setCommentText(""); loadFeed(); }
    catch (err: any) { alert(err.message || "Failed to comment"); }
    finally { setCommenting(null); }
  };

  const handleJoin = async (id: string) => {
    try { await api.joinCommunity(id); loadSuggestions(); loadMyCommunities(); }
    catch (err: any) { alert(err.message || "Failed to join"); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="min-h-screen pb-12">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Feed */}
          <div className="lg:col-span-2 space-y-5">
            {/* Tabs */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-fit">
                {(["feed", "trending"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                      activeTab === tab
                        ? "bg-[var(--accent)] text-black"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {tab === "feed" ? "Your Feed" : "Trending"}
                  </button>
                ))}
              </div>
              <Link href="/candidate/communities" className="text-sm text-[var(--accent)] font-medium hover:underline">
                Explore communities
              </Link>
            </div>

            {/* Composer */}
            <div className="surface-card p-5">
              <div className="flex items-center gap-3 mb-3">
                <Avatar name={user?.name || "You"} size="sm" />
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">{user?.name || "You"}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)]">Post to your network and keep momentum going</div>
                </div>
              </div>
              <textarea
                rows={3}
                className="input-field resize-none mb-3"
                placeholder="Share a lesson, a milestone, or a question you’re working through..."
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <select
                  className="input-field w-full sm:w-auto text-sm py-2"
                  value={selectedCommunity}
                  onChange={(e) => setSelectedCommunity(e.target.value)}
                >
                  <option value="">Select community...</option>
                  {myCommunities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <button
                  onClick={handleCreatePost}
                  disabled={posting || !newPostContent.trim() || !selectedCommunity}
                  className="btn-primary text-sm"
                >
                  <Send className="w-4 h-4" />
                  {posting ? "Posting..." : "Post"}
                </button>
              </div>
            </div>

            {/* Posts */}
            {posts.length === 0 ? (
              <EmptyState
                icon="compass"
                title="Your feed is empty"
                description="Join communities and share your story of work to get started."
                action={
                  <Link href="/candidate/communities" className="btn-primary text-sm">
                    <Compass className="w-4 h-4" />
                    Explore Communities
                  </Link>
                }
              />
            ) : (
              posts.map((post) => (
                <div key={post.id} className="surface-card p-5 animate-fade-in">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar name={post.user_name} size="sm" />
                    <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{post.user_name}</span>
                        {post.user_profession && (
                          <span className="text-[11px] px-2 py-0.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-full font-medium">
                            {post.user_profession}
                          </span>
                        )}
                        {post.user_last_company && (
                          <span className="text-[11px] text-[var(--text-tertiary)]">
                            • {post.user_last_company}
                          </span>
                        )}
                        <Link
                          href={`/candidate/communities/${post.community_id}`}
                          className="text-[11px] px-2 py-0.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-full font-medium hover:bg-[var(--accent)]/20 transition-colors"
                        >
                          {post.community_name}
                        </Link>
                      </div>
                      <span className="text-[11px] text-[var(--text-tertiary)]">{formatDate(post.created_at)}</span>
                    </div>
                  </div>

                  {/* Content */}
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed mb-4 whitespace-pre-wrap">
                    {post.content}
                  </p>

                  {/* Media */}
                  {post.media_urls?.length > 0 && (
                    <div className={cn("grid gap-2 mb-4", post.media_urls.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
                      {post.media_urls.map((url: string, i: number) => (
                        <img key={i} src={url} alt="" className="rounded-xl border border-[var(--border-subtle)] object-cover max-h-64 w-full" />
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1 pt-3 border-t border-[var(--border-subtle)]">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all",
                        post.is_liked
                          ? "text-red-400 bg-red-400/10"
                          : "text-[var(--text-tertiary)] hover:text-red-400 hover:bg-red-400/5"
                      )}
                    >
                      <Heart className={cn("w-4 h-4", post.is_liked && "fill-current")} />
                      {post.likes_count}
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-[var(--text-tertiary)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/5 transition-all">
                      <MessageCircle className="w-4 h-4" />
                      {post.comments_count}
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-[var(--text-tertiary)] hover:text-[var(--info)] hover:bg-[var(--info)]/5 transition-all ml-auto">
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-[var(--text-tertiary)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/5 transition-all">
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Comments */}
                  {post.comments_count > 0 && (
                    <div className="mt-3 space-y-2">
                      {post.comments.slice(0, 3).map((c: any, i: number) => (
                        <div key={i} className="flex items-start gap-2.5 bg-[var(--bg-base)] rounded-xl px-3 py-2.5">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--accent)] to-orange-600 flex items-center justify-center text-[9px] font-bold text-black shrink-0 mt-0.5">
                            {getInitials(c.user_name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">{c.user_name}</span>
                              <span className="text-[10px] text-[var(--text-tertiary)]">{formatDate(c.created_at)}</span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">{c.content}</p>
                          </div>
                        </div>
                      ))}
                      {post.comments_count > 3 && (
                        <button className="text-xs text-[var(--accent)] font-medium hover:underline pl-2">
                          View all {post.comments_count} comments
                        </button>
                      )}
                    </div>
                  )}

                  {/* Comment input */}
                  <div className="mt-3 flex items-center gap-2">
                    <Avatar name={user?.name || "You"} size="xs" />
                    <input
                      type="text"
                      className="input-field text-sm py-2"
                      placeholder="Write a comment..."
                      value={commenting === post.id ? commentText : ""}
                      onChange={(e) => { setCommenting(post.id); setCommentText(e.target.value); }}
                      onKeyDown={(e) => e.key === "Enter" && handleComment(post.id)}
                    />
                    <button
                      onClick={() => handleComment(post.id)}
                      disabled={commenting === post.id && !commentText.trim()}
                      className="p-2 rounded-lg bg-[var(--bg-surface-raised)] hover:bg-[var(--border-default)] text-[var(--accent)] transition-colors disabled:opacity-40"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* My Communities */}
            <div className="surface-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="section-title flex items-center gap-2">
                  <Users className="w-4 h-4" /> My Communities
                </h3>
                <Link href="/candidate/communities" className="text-xs text-[var(--accent)] font-medium hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-1">
                {myCommunities.slice(0, 6).map((c) => (
                  <Link
                    key={c.id}
                    href={`/candidate/communities/${c.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-base)] transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent)]/20 to-[var(--info)]/20 flex items-center justify-center text-xs font-bold text-[var(--accent)] shrink-0">
                      {c.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">{c.member_count} members</div>
                    </div>
                  </Link>
                ))}
                {myCommunities.length === 0 && (
                  <p className="text-xs text-[var(--text-tertiary)] py-2">No communities yet.</p>
                )}
              </div>
            </div>

            {/* Trending Topics */}
            <div className="surface-card p-5">
              <h3 className="section-title mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[var(--accent)]" /> Trending
              </h3>
              <div className="space-y-2">
                {[
                  { tag: "#layoff-support", count: "128 posts" },
                  { tag: "#interview-tips", count: "84 posts" },
                  { tag: "#hiring-now", count: "56 posts" },
                  { tag: "#system-design", count: "42 posts" },
                  { tag: "#resume-help", count: "37 posts" },
                ].map((t) => (
                  <div key={t.tag} className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--bg-base)] transition-colors cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                      <span className="text-sm text-[var(--text-primary)] font-medium">{t.tag}</span>
                    </div>
                    <span className="text-[11px] text-[var(--text-tertiary)]">{t.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Suggestions */}
            <div className="surface-card p-5">
              <h3 className="section-title mb-3">Suggested for You</h3>
              <div className="space-y-3">
                {suggestions.slice(0, 4).map((c) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-bold text-[var(--text-secondary)] shrink-0">
                      {c.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">{c.name}</div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">{c.member_count} members</div>
                    </div>
                    <button
                      onClick={() => handleJoin(c.id)}
                      className="p-1.5 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)]/20 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {suggestions.length === 0 && (
                  <p className="text-xs text-[var(--text-tertiary)]">No suggestions right now.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
