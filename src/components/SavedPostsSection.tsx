import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Compass,
  Eye,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Search,
  Share2,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ChatVideoPlayer } from './ChatVideoPlayer';

export interface SavedFeedPostItem {
  id: string;
  authorId: string;
  author: { name: string; handle: string; avatar: string };
  content: string;
  mediaUrl?: string;
  mediaType?: 'text' | 'image' | 'video';
  timestamp: string;
  likes: string[];
  comments: Array<{ id: string }>;
  shares: number;
  views: number;
}

interface SavedPostsSectionProps {
  currentUserId: string;
  bookmarkedPostIds: string[];
  posts: SavedFeedPostItem[];
  onToggleBookmark: (postId: string, mode?: 'toggle' | 'remove') => void;
  onClearAllBookmarks: () => void;
  onToggleLike: (postId: string) => void;
  onSharePost: (postId: string) => void;
  onZoomImage: (url: string) => void;
  onOpenFeed: () => void;
}

type SavedMediaFilter = 'all' | 'image' | 'video' | 'text';

export const SavedPostsSection: React.FC<SavedPostsSectionProps> = ({
  currentUserId,
  bookmarkedPostIds,
  posts,
  onToggleBookmark,
  onClearAllBookmarks,
  onToggleLike,
  onSharePost,
  onZoomImage,
  onOpenFeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<SavedMediaFilter>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const savedPosts = useMemo(() => {
    const byId = new Map<string, SavedFeedPostItem>();
    for (const p of posts) {
      byId.set(p.id, p);
    }
    const ordered: SavedFeedPostItem[] = [];
    for (const id of bookmarkedPostIds) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    return ordered;
  }, [posts, bookmarkedPostIds]);

  const counts = useMemo(() => {
    let images = 0;
    let videos = 0;
    let textOnly = 0;
    for (const p of savedPosts) {
      if (p.mediaType === 'image' && p.mediaUrl) images += 1;
      else if (p.mediaType === 'video' && p.mediaUrl) videos += 1;
      else textOnly += 1;
    }
    return { all: savedPosts.length, image: images, video: videos, text: textOnly };
  }, [savedPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedPosts.filter((p) => {
      if (mediaFilter === 'image' && !(p.mediaType === 'image' && p.mediaUrl)) return false;
      if (mediaFilter === 'video' && !(p.mediaType === 'video' && p.mediaUrl)) return false;
      if (mediaFilter === 'text' && Boolean(p.mediaUrl)) return false;
      if (!q) return true;
      return (
        p.content.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q) ||
        p.author.handle.toLowerCase().includes(q)
      );
    });
  }, [savedPosts, mediaFilter, searchQuery]);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <BookmarkCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white truncate">
              Saved Posts
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              <span>
                {savedPosts.length} saved {savedPosts.length === 1 ? 'post' : 'posts'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{counts.image} photos</span>
              <span aria-hidden="true">·</span>
              <span>{counts.video} videos</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFeed}
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Browse Newsfeed</span>
          </button>

          {savedPosts.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-rose-400 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Clear Confirmation */}
      {confirmClearAll && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">
            Remove all {savedPosts.length} bookmarked posts from your Saved section?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClearAll(false);
                onClearAllBookmarks();
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold whitespace-nowrap"
            >
              Confirm Clear
            </button>
          </div>
        </div>
      )}

      {/* Search & Media Filter Bar */}
      {savedPosts.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved posts or authors..."
              className="w-full min-h-[40px] pl-9 pr-9 py-2 rounded-xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] dark:focus:border-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'image', label: `Photos (${counts.image})`, icon: ImageIcon },
                { id: 'video', label: `Videos (${counts.video})`, icon: Video },
                { id: 'text', label: `Notes (${counts.text})` },
              ] as Array<{ id: SavedMediaFilter; label: string; icon?: React.FC<{ className?: string }> }>
            ).map((tab) => {
              const active = mediaFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMediaFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {savedPosts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-amber-500 flex items-center justify-center">
            <Bookmark className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              No saved posts yet
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Tap the Save button on any Newsfeed post to bookmark it here for quick reading anytime across your devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFeed}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-2 transition"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Newsfeed</span>
          </button>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No saved posts match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setMediaFilter('all');
            }}
            className="text-xs font-bold text-[#2563EB] dark:text-sky-400 hover:underline"
          >
            Reset search &amp; filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const isLiked = post.likes.includes(currentUserId);
            return (
              <article
                key={post.id}
                className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 transition-colors"
              >
                {/* Author Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={post.author.avatar}
                      alt={post.author.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
                        {post.author.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span>{post.author.handle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.timestamp}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(post.id, 'remove')}
                    title="Remove from Saved"
                    className="px-3 py-1.5 rounded-xl bg-amber-500/12 dark:bg-amber-500/15 hover:bg-rose-500/15 border border-amber-500/35 hover:border-rose-400/50 text-amber-700 dark:text-amber-300 hover:text-rose-600 dark:hover:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>Saved</span>
                  </button>
                </div>

                {/* Body Content */}
                {post.content && (
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
                    {post.content}
                  </p>
                )}

                {/* Media */}
                {post.mediaUrl && post.mediaType === 'image' && (
                  <button
                    type="button"
                    onClick={() => onZoomImage(post.mediaUrl!)}
                    className="block w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950"
                  >
                    <img
                      src={post.mediaUrl}
                      alt={`Saved post media by ${post.author.name}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[420px] object-cover hover:opacity-95 transition"
                    />
                  </button>
                )}

                {post.mediaUrl && post.mediaType === 'video' && (
                  <ChatVideoPlayer
                    src={post.mediaUrl}
                    title={post.author.name}
                    subtitle={post.timestamp}
                  />
                )}

                {/* Unboxed Engagement Metadata & Actions */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart className={`w-3.5 h-3.5 ${post.likes.length > 0 ? 'text-rose-500 fill-rose-500' : ''}`} />
                      {post.likes.length.toLocaleString()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" />
                      {post.comments.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Share2 className="w-3.5 h-3.5" />
                      {post.shares || 0}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {(post.views || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                        isLiked
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/40'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                      <span>{isLiked ? 'Liked' : 'Like'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSharePost(post.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
