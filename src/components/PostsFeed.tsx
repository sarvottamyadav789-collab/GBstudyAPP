import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Clock, MessageSquare, Pin, Search, Send, X } from 'lucide-react';
import { AppConfig, PostItem, UserProfile } from '../types';

interface PostsFeedProps {
  posts: PostItem[];
  user: UserProfile;
  appConfig: AppConfig;
  votedOptions: Record<string, string>;
  userReactions: Record<string, string[]>;
  onVote: (postId: string, optionId: string) => void;
  onReact: (postId: string, emoji: string) => void;
  onAddComment: (postId: string, text: string) => Promise<void> | void;
  onRefresh?: () => Promise<void> | void;
}

export const PostsFeed: React.FC<PostsFeedProps> = ({
  posts,
  user,
  appConfig,
  votedOptions,
  userReactions,
  onVote,
  onReact,
  onAddComment,
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSyncing, setIsSyncing] = useState(true);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentSentNotice, setCommentSentNotice] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsSyncing(false), 700);
    return () => clearTimeout(t);
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await onRefresh?.();
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  const filteredPosts = posts.filter((post) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      (post.body?.toLowerCase().includes(q) ?? false) ||
      (post.options?.some((opt) => opt.label.toLowerCase().includes(q)) ?? false)
    );
  });

  const activeCommentPost = posts.find((p) => p.id === commentPostId) ?? null;

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentPostId || !commentText.trim()) return;
    await onAddComment(commentPostId, commentText.trim());
    setCommentText('');
    setCommentSentNotice(true);
    setTimeout(() => setCommentSentNotice(false), 2200);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-dvh pb-28">
      {/* Top Search + Syncing Bar */}
      <div className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#090d18]/95 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2.5">
            <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts karo..."
              className="w-full bg-transparent text-[15px] text-white placeholder:text-slate-300/90 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleManualSync}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-cyan-500/20 bg-[#101c33] px-3 py-1 text-xs font-semibold text-[#38bdf8] cursor-pointer"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSyncing ? 'bg-[#38bdf8] animate-pulse' : 'bg-emerald-400'
              }`}
            />
            <span>{isSyncing ? 'Syncing...' : 'Synced'}</span>
          </button>
        </div>
      </div>

      {/* Pinned Strip (Admin Controlled) */}
      <a
        href={appConfig.pinnedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 border-b border-white/[0.06] bg-[#141a2e]/95 px-4 py-2.5 text-xs font-bold tracking-wide text-amber-200 transition-colors hover:bg-[#19213a]"
      >
        <Pin className="h-3.5 w-3.5 shrink-0 text-rose-400 fill-rose-400" />
        <span className="truncate">{appConfig.pinnedText}</span>
      </a>

      {/* Feed List */}
      <div className="space-y-4 px-3.5 pt-3.5">
        {filteredPosts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0e131e]/85 p-8 text-center">
            <p className="text-sm font-medium text-slate-400">
              {searchQuery.trim()
                ? 'Koi post nahi mila.'
                : 'Abhi koi post ya poll nahi hai.'}
            </p>
          </div>
        ) : (
          filteredPosts.map((post, idx) => {
            const selectedOptionId = votedOptions[post.id];
            const totalVotes = post.totalVotes ?? 0;
            const totalReactions = post.reactions.reduce((acc, r) => acc + r.count, 0);
            const postUserReacts = userReactions[post.id] ?? [];

            return (
              <React.Fragment key={post.id}>
                {post.dateGroup && (
                  <div className="flex justify-center py-0.5">
                    <span className="rounded-full border border-white/10 bg-[#141a29] px-4 py-1 text-xs font-medium text-slate-300">
                      {post.dateGroup}
                    </span>
                  </div>
                )}

                <article
                  className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#0e1320]/95 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                  style={
                    idx % 3 === 0
                      ? {
                          backgroundImage:
                            'radial-gradient(circle at 18% 0%, rgba(56,189,248,0.12), transparent 55%)',
                        }
                      : idx % 3 === 1
                        ? {
                            backgroundImage:
                              'radial-gradient(circle at 18% 0%, rgba(217,119,6,0.22), transparent 58%)',
                          }
                        : {
                            backgroundImage:
                              'radial-gradient(circle at 20% 0%, rgba(244,63,94,0.22), transparent 55%)',
                          }
                  }
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium tabular-nums text-slate-300">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {post.time}
                    </span>
                  </div>

                  <h3 className="flex items-start gap-2 font-display text-[15px] font-bold leading-snug text-white">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-200/95 text-[11px]">
                      {post.isPoll ? '📊' : '📢'}
                    </span>
                    <span>{post.title}</span>
                  </h3>

                  {post.body && (
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-300">
                      {post.body}
                    </p>
                  )}

                  {post.options && post.options.length > 0 && (
                    <div className="mt-3.5 space-y-2.5">
                      {post.options.map((opt) => {
                        const isSelected = selectedOptionId === opt.id;
                        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onVote(post.id, opt.id)}
                            className={`relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-all active:scale-[0.99] cursor-pointer ${
                              isSelected
                                ? 'border-cyan-400/60 bg-[#14253d] text-white'
                                : 'border-white/[0.08] bg-[#161c2c] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {selectedOptionId && (
                              <span
                                className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                                  isSelected ? 'bg-cyan-500/20' : 'bg-white/[0.05]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            )}
                            <span className="relative z-10 pr-2">{opt.label}</span>
                            {selectedOptionId && (
                              <span className="relative z-10 text-xs font-bold tabular-nums text-cyan-300">
                                {pct}%
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {post.isPoll && typeof post.totalVotes === 'number' && (
                    <p className="mt-3 text-xs font-medium tabular-nums text-slate-400">
                      {totalVotes} votes
                    </p>
                  )}

                  {/* Reaction Chips */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {post.reactions.map((react) => {
                      const reacted = postUserReacts.includes(react.emoji);
                      return (
                        <button
                          key={react.emoji}
                          type="button"
                          onClick={() => onReact(post.id, react.emoji)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer ${
                            reacted
                              ? 'border-cyan-400/50 bg-cyan-500/20 text-white'
                              : 'border-white/[0.08] bg-[#161c2c] text-slate-200 hover:border-white/20'
                          }`}
                        >
                          <span>{react.emoji}</span>
                          {react.count > 0 && (
                            <span className="tabular-nums text-[11px]">{react.count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2.5 text-xs font-medium tabular-nums text-slate-400">
                    {totalReactions} reactions
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <button
                      type="button"
                      onClick={() => setCommentPostId(post.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.1] cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Private comment
                        {post.comments && post.comments.length > 0
                          ? ` (${post.comments.length})`
                          : ''}
                      </span>
                    </button>

                    <span className="text-[11px] italic text-slate-500">... swipe karo</span>
                  </div>
                </article>
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} className="h-2" />
      </div>

      {/* Floating Purple Scroll-to-Bottom Button */}
      <button
        type="button"
        onClick={scrollToBottom}
        aria-label="Scroll to latest posts"
        className="fixed bottom-24 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-[#6366f1] to-[#a855f7] text-white shadow-[0_8px_24px_rgba(99,102,241,0.45)] transition-transform active:scale-95 cursor-pointer sm:right-[calc(50%-205px)]"
      >
        <ArrowDown className="h-5 w-5" />
      </button>

      {/* Private Comment Modal */}
      {activeCommentPost && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm"
          onClick={() => setCommentPostId(null)}
        >
          <div
            className="w-full max-w-[440px] rounded-t-[28px] sm:rounded-[28px] border border-white/12 bg-[#101727] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-white">Private Comment</h4>
                <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">
                  {activeCommentPost.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommentPostId(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-48 space-y-2.5 overflow-y-auto pr-1">
              {commentSentNotice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-2.5 text-center text-xs font-semibold text-emerald-300">
                  Private comment Admin ko bhej diya gaya hai!
                </div>
              )}

              {!activeCommentPost.comments || activeCommentPost.comments.length === 0 ? (
                <p className="rounded-2xl bg-[#161f33] p-4 text-center text-xs text-slate-400">
                  Your private feedback goes directly to GB STUDY admin.
                </p>
              ) : (
                activeCommentPost.comments.map((c) => (
                  <div key={c.id} className="rounded-2xl border border-white/[0.06] bg-[#161f33] p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-cyan-300">{c.author}</span>
                      <span>{c.time}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-200">{c.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSubmitComment} className="mt-4 flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`Comment as ${user.name}...`}
                className="flex-1 rounded-2xl border border-white/10 bg-[#070b14] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-[#38bdf8] to-[#818cf8] text-[#050814] cursor-pointer"
                aria-label="Send comment"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
