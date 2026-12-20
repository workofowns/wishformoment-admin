import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchApi, getWishUrl } from "@/lib/api";
import {
  Mail,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCw,
  Eye,
  ExternalLink,
  Copy,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type EmailStatus = "pending" | "sent" | "failed";
type WishType = "free" | "premium";

interface EmailLogRow {
  id: string;
  wish_id: string | null;
  user_id: string | null;
  email: string;
  template: string;
  category: string | null;
  wish_type: WishType;
  subject: string;
  status: EmailStatus;
  provider: string;
  provider_message_id: string | null;
  provider_response: Record<string, unknown> | null;
  attempts: number;
  max_attempts: number;
  next_retry_at: string | null;
  error: string | null;
  payload: Record<string, unknown>;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
  user_display_name?: string | null;
  template_name?: string | null;
}

interface EmailLogsResponse {
  rows: EmailLogRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    total: string;
    sent_count: string;
    failed_count: string;
    pending_count: string;
    free_count: string;
    premium_count: string;
  };
  categories: string[];
}

const STATUS_META: Record<
  EmailStatus,
  { label: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  sent: {
    label: "Sent",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    Icon: XCircle,
  },
  pending: {
    label: "Pending",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    Icon: Clock,
  },
};

function EmailStatusBadge({ status }: { status: EmailStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {meta.label}
    </span>
  );
}

export default function EmailManagement() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | EmailStatus>("all");
  const [wishTypeFilter, setWishTypeFilter] = useState<"all" | WishType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);

  const queryParams = new URLSearchParams({
    page: String(page),
    limit: "20",
    status: statusFilter,
    wishType: wishTypeFilter,
    category: categoryFilter,
  });
  if (search.trim()) {
    queryParams.set("search", search.trim());
  }

  const { data, isLoading, isFetching, refetch } = useQuery<EmailLogsResponse>({
    queryKey: ["admin-emails", page, search, statusFilter, wishTypeFilter, categoryFilter],
    queryFn: () => fetchApi(`/emails?${queryParams.toString()}`),
  });

  const { data: detailData, isLoading: isDetailLoading } = useQuery<EmailLogRow>({
    queryKey: ["admin-email-detail", selectedEmailId],
    queryFn: () => fetchApi(`/emails/${selectedEmailId}`),
    enabled: Boolean(selectedEmailId),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) =>
      fetchApi(`/emails/${id}/retry`, { method: "POST" }),
    onSuccess: (res: { success: boolean; email?: EmailLogRow }) => {
      if (res?.success) {
        toast.success("Email retried and sent successfully");
      } else {
        toast.error(res?.email?.error || "Retry attempted, but delivery failed");
      }
      queryClient.invalidateQueries({ queryKey: ["admin-emails"] });
      if (selectedEmailId) {
        queryClient.invalidateQueries({ queryKey: ["admin-email-detail", selectedEmailId] });
      }
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to retry email");
    },
  });

  const stats = data?.stats;
  const rows = data?.rows ?? [];
  const categories = data?.categories ?? [];

  const copyText = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-primary/10 text-primary">
              <Mail className="w-5 h-5" />
            </span>
            Email Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor Wish Created confirmation emails, delivery status, provider responses, and retry failures.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card hover:bg-muted/60 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Emails</p>
          <p className="text-2xl font-bold mt-1">{stats?.total ?? "0"}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-4">
          <p className="text-xs font-medium text-emerald-700">Sent</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{stats?.sent_count ?? "0"}</p>
        </div>
        <div className="rounded-2xl border border-red-200/70 bg-red-50/40 p-4">
          <p className="text-xs font-medium text-red-700">Failed</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{stats?.failed_count ?? "0"}</p>
        </div>
        <div className="rounded-2xl border border-amber-200/70 bg-amber-50/40 p-4">
          <p className="text-xs font-medium text-amber-700">Pending</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{stats?.pending_count ?? "0"}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by user name, email, or wish ID..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "all" | EmailStatus);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Success (Sent)</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
            </select>

            {/* Wish Type Filter */}
            <select
              aria-label="Filter by wish type"
              value={wishTypeFilter}
              onChange={(e) => {
                setWishTypeFilter(e.target.value as "all" | WishType);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All Types</option>
              <option value="premium">Premium</option>
              <option value="free">Free</option>
            </select>

            {/* Category Filter */}
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 capitalize"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Wish &amp; Category</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Attempts</th>
                <th className="py-3 px-4">Sent / Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    Loading email logs...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No email logs match your current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">
                        {row.user_display_name || "User"}
                      </div>
                      <div className="text-xs text-muted-foreground">{row.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground">
                        {row.template_name || row.template}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <span className="capitalize">{row.category || "generic"}</span>
                        {row.wish_id && (
                          <>
                            <span>•</span>
                            <span className="font-mono">{row.wish_id.slice(0, 8)}…</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                          row.wish_type === "premium"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        }`}
                      >
                        {row.wish_type === "premium" && <Sparkles className="w-3 h-3" />}
                        {row.wish_type === "premium" ? "Premium" : "Free"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <EmailStatusBadge status={row.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {row.attempts} / {row.max_attempts}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {row.sent_at
                        ? format(new Date(row.sent_at), "dd MMM yyyy, HH:mm")
                        : format(new Date(row.created_at), "dd MMM yyyy, HH:mm")}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEmailId(row.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        {row.status !== "sent" && (
                          <button
                            type="button"
                            onClick={() => retryMutation.mutate(row.id)}
                            disabled={retryMutation.isPending}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            Retry
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground">
            <span>
              Page {data.page} of {data.totalPages} ({data.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-border hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Email Details Modal */}
      <Dialog open={Boolean(selectedEmailId)} onOpenChange={(open) => !open && setSelectedEmailId(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              Email Delivery Details
            </DialogTitle>
            <DialogDescription>
              Full delivery trace, provider response, and retry controls.
            </DialogDescription>
          </DialogHeader>

          {isDetailLoading || !detailData ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading email details...
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-4">
                <div>
                  <span className="text-xs text-muted-foreground block">Recipient</span>
                  <span className="font-semibold">{detailData.user_display_name || "User"}</span>
                  <span className="text-xs text-muted-foreground block">{detailData.email}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Status</span>
                  <div className="mt-1">
                    <EmailStatusBadge status={detailData.status} />
                  </div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Wish</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-medium">{detailData.template_name || detailData.template}</span>
                    {detailData.wish_id && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyText(detailData.wish_id!, "Wish ID")}
                          className="text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Copy Wish ID"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={getWishUrl(detailData.wish_id)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-0.5 text-xs"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Sent Time</span>
                  <span className="font-medium">
                    {detailData.sent_at
                      ? format(new Date(detailData.sent_at), "dd MMM yyyy, HH:mm:ss")
                      : "Not sent yet"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Attempts</span>
                  <span className="font-mono font-semibold">
                    {detailData.attempts} / {detailData.max_attempts}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Provider &amp; Message ID</span>
                  <span className="font-mono text-xs break-all">
                    {detailData.provider}
                    {detailData.provider_message_id ? ` • ${detailData.provider_message_id}` : ""}
                  </span>
                </div>
              </div>

              {detailData.error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                  <p className="text-xs font-bold uppercase tracking-wider mb-1">Error Message</p>
                  <p className="text-xs font-mono whitespace-pre-wrap break-words">{detailData.error}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Provider Response
                </p>
                <pre className="rounded-xl border border-border bg-muted/40 p-3 text-xs font-mono overflow-x-auto">
                  {JSON.stringify(detailData.provider_response ?? { message: "No provider response recorded" }, null, 2)}
                </pre>
              </div>

              {detailData.status !== "sent" && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => retryMutation.mutate(detailData.id)}
                    disabled={retryMutation.isPending}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <RotateCw className={`w-4 h-4 ${retryMutation.isPending ? "animate-spin" : ""}`} />
                    Retry Email
                  </button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
