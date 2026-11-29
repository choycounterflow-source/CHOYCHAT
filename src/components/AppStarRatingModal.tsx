import React, { useState, useEffect } from 'react';
import { Star, X, Sparkles, CheckCircle2 } from 'lucide-react';

interface AppStarRatingModalProps {
  open: boolean;
  userName: string;
  sessionMinutes: number;
  initialRating?: number;
  initialComment?: string;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Fair Experience',
  3: 'Good App',
  4: 'Great Experience!',
  5: 'Awesome! 5 Stars!',
};

export const AppStarRatingModal: React.FC<AppStarRatingModalProps> = ({
  open,
  userName,
  sessionMinutes,
  initialRating = 5,
  initialComment = '',
  onClose,
  onSubmit,
}) => {
  const [selectedRating, setSelectedRating] = useState<number>(initialRating || 5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(initialComment);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedDone, setSubmittedDone] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedRating(initialRating || 5);
      setComment(initialComment || '');
      setHoveredRating(0);
      setError(null);
      setSubmittedDone(false);
    }
  }, [open, initialRating, initialComment]);

  if (!open) return null;

  const displayStar = hoveredRating || selectedRating;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(selectedRating, comment);
      setSubmittedDone(true);
      setTimeout(() => {
        setSubmittedDone(false);
        onClose();
      }, 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save your rating.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-amber-400/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close rating prompt"
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X className="w-4 h-4" />
        </button>

        {submittedDone ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-950 dark:text-white">Thank You, {userName}!</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your {selectedRating}-star review helps us make Choy Chat even better.
            </p>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-4">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 text-slate-950 mx-auto flex items-center justify-center shadow-lg">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-950 dark:text-white">
                Enjoying Choy Chat, {userName}?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {sessionMinutes >= 30
                  ? `You have been active for ${sessionMinutes} minutes! Tap the stars below to rate your experience.`
                  : 'Tap the stars below to share your 5-star rating & feedback.'}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 py-2">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= displayStar;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => setSelectedRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="p-1.5 rounded-xl hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-9 h-9 transition ${
                          active
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_2px_6px_rgba(251,191,36,0.5)]'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                {displayStar} / 5 — {RATING_LABELS[displayStar]}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Feedback or Suggestion (Optional)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell us what you love or what we should improve..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold">
                {error}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold"
              >
                Maybe Later
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs font-black shadow-lg transition disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : `Submit ${selectedRating}★ Rating`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
