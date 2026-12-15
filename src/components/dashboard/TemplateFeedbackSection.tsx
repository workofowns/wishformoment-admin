import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import {
  MessageSquare,
  Star,
  Pencil,
  Check,
  X,
  Search,
  User,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface TemplateCommentItem {
  id: string;
  template_id: string;
  user_id: string;
  body: string;
  rating: number | null;
  author_name: string | null;
  display_name: string | null;
  user_display_name: string | null;
  user_email: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface TemplateCommentStats {
  total: number;
  avg_rating: string | number;
  rated_count: number;
}

interface TemplateCommentsResponse {
  rows: TemplateCommentItem[];
  total: number;
  page: number;
  limit: number;
  stats?: TemplateCommentStats;
}

interface TemplateFeedbackSectionProps {
  templateId: string;
}

function StarRatingDisplay({ rating }: { rating: number | null }) {
  if (rating == null) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
        No rating
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5" title={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={13}
          className={
            n <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-slate-200 text-slate-200"
          }
          strokeWidth={1.5}
        />
      ))}
      <span className="ml-1 text-[11px] font-bold text-slate-600">{rating}.0</span>
    </span>
  );
}

export default function TemplateFeedbackSection({ templateId }: TemplateFeedbackSectionProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [ratingFilter, setRatingFilter] = useState("");
  const [search, setSearch] = useState("");
  const limit = 10;

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editRating, setEditRating] = useState<number | null>(5);
  const [editBody, setEditBody] = useState("");

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (ratingFilter) params.set("rating", ratingFilter);
  if (search.trim()) params.set("search", search.trim());

  const { data, isLoading, isFetching } = useQuery<TemplateCommentsResponse>({
    queryKey: ["adminTemplateComments", templateId, page, ratingFilter, search.trim()],
    queryFn: () => fetchApi(`/templates/${templateId}/comments?${params.toString()}`),
    enabled: Boolean(templateId),
    refetchOnWindowFocus: false,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      commentId,
      payload,
    }: {
      commentId: string;
      payload: { display_name: string; rating: number | null; body: string };
    }) =>
      fetchApi(`/templates/${templateId}/comments/${commentId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.success("Template feedback updated successfully");
      queryClient.invalidateQueries({ queryKey: ["adminTemplateComments", templateId] });
      setEditingId(null);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update template feedback");
    },
  });

  const startEditing = (comment: TemplateCommentItem) => {
    setEditingId(comment.id);
    setEditUsername(comment.display_name || comment.user_display_name || "");
    setEditRating(comment.rating ?? null);
    setEditBody(comment.body || "");
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleSaveEdit = (commentId: string) => {
    const trimmedName = editUsername.trim();
    const trimmedBody = editBody.trim();
    if (!trimmedName) {
      toast.error("Username cannot be empty");
      return;
    }
    if (!trimmedBody) {
      toast.error("Feedback message cannot be empty");
      return;
    }
    updateMutation.mutate({
      commentId,
      payload: {
        display_name: trimmedName,
        rating: editRating,
        body: trimmedBody,
      },
    });
  };

  const rows = data?.rows || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const stats = data?.stats;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-800">Template Feedback &amp; Reviews</h2>
            <p className="text-[11px] text-slate-400">
              View and edit user comments, display names, and star ratings shown on the frontend
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        {stats && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
              Total: {stats.total}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(stats.avg_rating || 0).toFixed(1)} avg
            </span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by username, email, or feedback message..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40 transition-all placeholder:text-slate-400"
          />
        </div>
        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={String(r)}>
              {r} ★
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin" />
          Loading template feedback...
        </div>
      ) : rows.length === 0 ? (
        <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
          <MessageSquare className="w-7 h-7 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No feedback found</p>
          <p className="text-xs text-slate-400 mt-0.5">
            {search || ratingFilter
              ? "Try clearing your search or rating filter."
              : "Users haven't submitted any reviews or comments for this template yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((comment) => {
            const isRowEditing = editingId === comment.id;
            const displayName = comment.display_name || comment.user_display_name || "Anonymous";
            const isOverridden =
              Boolean(comment.author_name?.trim()) &&
              comment.author_name?.trim() !== comment.user_display_name?.trim();

            return (
              <div
                key={comment.id}
                className={`rounded-2xl border p-4 transition-all ${
                  isRowEditing
                    ? "bg-primary/[0.02] border-primary/40 shadow-xs"
                    : "bg-slate-50/70 border-slate-200/80 hover:border-slate-300"
                }`}
              >
                {isRowEditing ? (
                  /* ── Inline Edit Mode ── */
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        Editing Feedback
                      </span>
                      {comment.user_email && (
                        <span className="text-[11px] text-slate-400">
                          Account: {comment.user_email}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Username */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Username *
                        </label>
                        <input
                          type="text"
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          maxLength={150}
                          placeholder="Display name"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40"
                        />
                      </div>

                      {/* Rating */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Feedback Rating
                          </label>
                          {editRating !== null && (
                            <button
                              type="button"
                              onClick={() => setEditRating(null)}
                              className="text-[10px] font-semibold text-slate-400 hover:text-rose-500 transition-colors"
                            >
                              Clear rating
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 h-[38px] px-3 rounded-xl bg-white border border-slate-200">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditRating(star)}
                              className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                              title={`Set ${star} star${star > 1 ? "s" : ""}`}
                            >
                              <Star
                                size={18}
                                className={
                                  editRating !== null && star <= editRating
                                    ? "fill-amber-400 text-amber-400"
                                    : "fill-slate-100 text-slate-300"
                                }
                              />
                            </button>
                          ))}
                          <span className="ml-auto text-xs font-bold text-slate-500">
                            {editRating !== null ? `${editRating} / 5` : "None"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Message */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Feedback Message *
                        </label>
                        <span className="text-[10px] text-slate-400">
                          {editBody.length}/1000
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        placeholder="Feedback message..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40 resize-y"
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        disabled={updateMutation.isPending}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 transition-colors inline-flex items-center gap-1.5"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(comment.id)}
                        disabled={updateMutation.isPending}
                        className="px-4 py-1.5 rounded-xl btn-primary text-white text-xs font-bold shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {updateMutation.isPending ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Save Feedback
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ── Read Mode ── */
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {comment.avatar_url ? (
                          <img
                            src={comment.avatar_url}
                            alt={displayName}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-800 truncate">
                              {displayName}
                            </span>
                            {isOverridden && (
                              <span
                                className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 text-[10px] font-semibold"
                                title={`Original user: ${comment.user_display_name}`}
                              >
                                Edited Name
                              </span>
                            )}
                            <StarRatingDisplay rating={comment.rating} />
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 flex-wrap">
                            {comment.user_email && <span>{comment.user_email}</span>}
                            <span>&bull;</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(comment.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEditing(comment)}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:text-primary hover:border-primary/40 transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap pl-10.5">
                      {comment.body}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {page} of {totalPages} ({total} total)
            {isFetching && " • Refreshing..."}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
