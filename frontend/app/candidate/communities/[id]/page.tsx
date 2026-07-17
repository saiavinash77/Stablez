"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { api, logout, isLoggedIn } from "@/lib/api";
import { Heart, MessageCircle, Send, Users, ArrowLeft, Loader2, UserPlus, LogOut } from "lucide-react";

export default function CommunityDetailPage() {
  const router = useRouter();
  const params = useParams();
  const communityId = params.id as string;

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [newPostContent, setNewPostContent] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentingPostId, setCommentingPostId] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push("/login");
      return;
    }
    if (communityId) {
      loadCommunity();
      loadPosts();
      api.me().then(setUser).catch(() => {});
    }
  }, [communityId]);

  const loadCommunity = async () => {
    try {
      const res = await api.getCommunity(communityId);
      setCommunity(res);
    } catch (err: any) {
      if (err.message?.includes("404")) {
        router.push("/candidate/communities");
      }
    }
  };

  const loadPosts = async () => {
    try {
      const res = await api.listPosts(communityId, 50);
      setPosts(res.items || []);
    } catch (err) {
      console.error("Posts load error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    try {
      await api.joinCommunity(communityId);
      loadCommunity();
    } catch (err: any) {
      alert(err.message || "Failed to join");
    }
  };

  const handleLeave = async () => {
    try {
      await api.leaveCommunity(communityId);
      loadCommunity();
    } catch (err: any) {
      alert(err.message || "Failed to leave");
    }
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;
    setPosting(true);
    try {
      await api.createPost(communityId, newPostContent.trim());
      setNewPostContent("");
      loadPosts();
    } catch (err: any) {
      alert(err.message || "Failed to post");
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await api.toggleLike(postId);
      loadPosts();
    } catch (err) {
      console.error("Like error:", err);
    }
  };

  const handleComment = async (postId: string) => {
    if (!commentText.trim()) return;
    setCommentingPostId(postId);
    try {
      await api.addComment(postId, commentText.trim());
      setCommentText("");
      loadPosts();
    } catch (err: any) {
      alert(err.message || "Failed to comment");
    } finally {
      setCommentingPostId(null);
    }
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!community) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 mb-4">Community not found</p>
          <Link href="/candidate/communities" className="text-amber-500 hover:underline">← Back to Communities</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Nav */}
      <nav className="bg-[#141420] border-b border-gray-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <Link href="/candidate/dashboard" className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Stablez
          </Link>
          <div className="hidden md:flex items-center gap-4 text-sm">
            <Link href="/candidate/feed" className="text-gray-400 hover:text-white transition-colors">Feed</Link>
            <Link href="/candidate/communities" className="text-amber-500 font-medium">Communities</Link>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-300 hidden sm:inline">{user?.name}</span>
          <button onClick={logout} className="text-sm text-red-400 hover:text-red-300">Log out</button>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Back */}
        <Link href="/candidate/communities" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> All Communities
        </Link>

        {/* Community Header */}
        <div className="bg-[#141420] border border-gray-800 rounded-2xl p-6 mb-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl font-bold mb-2">{community.name}</h1>
              <p className="text-gray-400 text-sm leading-relaxed mb-4">{community.description}</p>
              <div className="flex items-center gap-3 flex-wrap">
                {community.skill_tags?.map((tag: string, i: number) => (
                  <span key={i} className="text-xs px-2.5 py-1 bg-gray-900 border border-gray-800 text-gray-400 rounded-full">{tag}</span>
                ))}
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {community.member_count} members
                </span>
              </div>
            </div>
            <div>
              {community.is_member ? (
                <button
                  onClick={handleLeave}
                  className="px-4 py-2.5 border border-gray-700 text-gray-400 text-sm font-semibold rounded-xl hover:bg-gray-800 transition-all flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Leave
                </button>
              ) : (
                <button
                  onClick={handleJoin}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-black text-sm font-semibold rounded-xl transition-all flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" /> Join
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Post Composer */}
        {community.is_member && (
          <div className="bg-[#141420] border border-gray-800 rounded-2xl p-5 mb-8">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Share in {community.name}</h3>
            <textarea
              rows={3}
              className="w-full bg-[#0a0a0a] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-500 transition-all resize-none mb-3"
              placeholder="Share your Story of Work..."
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
            />
            <div className="flex justify-end">
              <button
                onClick={handleCreatePost}
                disabled={posting || !newPostContent.trim()}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-black text-sm font-semibold rounded-xl transition-all flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                {posting ? "Posting..." : "Post"}
              </button>
            </div>
          </div>
        )}

        {/* Posts */}
        <div className="space-y-6">
          {posts.length === 0 ? (
            <div className="bg-[#141420] border border-gray-800 rounded-2xl p-8 text-center">
              <MessageCircle className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">No posts yet. {community.is_member ? "Be the first to share!" : "Join to start posting."}</p>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="bg-[#141420] border border-gray-800 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-sm font-bold text-black">
                    {post.user_name?.charAt(0)?.toUpperCase() || "U"}
                  </div>
whats next                   <div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold">{post.user_name}</div>
                      {post.user_profession && (
                        <span className="text-[11px] px-2 py-0.5 bg-amber-500/10 text-amber-500 rounded-full font-medium">
                          {post.user_profession}
                        </span>
                      )}
                      {post.user_last_company && (
                        <span className="text-[11px] text-gray-500">
                          • {post.user_last_company}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500">{formatDate(post.created_at)}</div>
                  </div>
                </div>

                <p className="text-sm text-gray-200 leading-relaxed mb-4 whitespace-pre-wrap">{post.content}</p>

                {post.media_urls?.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {post.media_urls.map((url: string, i: number) => (
                      <img key={i} src={url} alt="" className="rounded-xl border border-gray-800 object-cover max-h-60 w-full" />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-6 pt-3 border-t border-gray-800">
                  <button
                    onClick={() => handleLike(post.id)}
                    className={`flex items-center gap-2 text-sm transition-colors ${post.is_liked ? "text-red-400" : "text-gray-400 hover:text-red-400"}`}
                  >
                    <Heart className={`w-4 h-4 ${post.is_liked ? "fill-current" : ""}`} />
                    {post.likes_count}
                  </button>
                  <button className="flex items-center gap-2 text-sm text-gray-400 hover:text-amber-500 transition-colors">
                    <MessageCircle className="w-4 h-4" />
                    {post.comments_count}
                  </button>
                </div>

                {/* Comments */}
                {post.comments_count > 0 && (
                  <div className="mt-3 space-y-2">
                    {post.comments.slice(0, 5).map((c: any, i: number) => (
                      <div key={i} className="bg-[#0a0a0a] rounded-xl px-3 py-2 text-sm">
                        <span className="font-semibold text-gray-300">{c.user_name}</span>
                        <span className="text-gray-500 text-xs ml-2">{formatDate(c.created_at)}</span>
                        <p className="text-gray-400 mt-0.5">{c.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Comment input */}
                {community.is_member && (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      className="flex-1 bg-[#0a0a0a] border border-gray-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                      placeholder="Add a comment..."
                      value={commentingPostId === post.id ? commentText : ""}
                      onChange={(e) => {
                        setCommentingPostId(post.id);
                        setCommentText(e.target.value);
                      }}
                      onKeyDown={(e) => e.key === "Enter" && handleComment(post.id)}
                    />
                    <button
                      onClick={() => handleComment(post.id)}
                      disabled={commentingPostId === post.id && !commentText.trim()}
                      className="px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-xl text-sm text-amber-500 transition-colors"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
