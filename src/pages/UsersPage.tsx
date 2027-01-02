import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";

import {
  Search, ChevronDown, ChevronLeft, ChevronRight, BadgeCheck,
  Trash2, UserCog, Loader2, Eye, ArrowRight, RefreshCw, Users, X,
  Calendar, CalendarDays, TrendingUp, UserPlus
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

// ── Types ────────────────────────────────────────────────────────────────────

interface User {
  id: string;
  display_name: string;
  email: string;
  role: string;
  is_verified: boolean;
  created_at: string;
}

interface UserStats {
  total: number;
  today: number;
  last7Days: number;
  last30Days: number;
}

interface UsersResponse {
  rows: User[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  stats?: UserStats;
}

// ── Main Component ────────────────────────────────────────────────────────────

const UsersPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching, refetch } = useQuery<UsersResponse>({
    queryKey: ["adminUsers", page, limit, startDate, endDate, debouncedSearch],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (debouncedSearch) params.set("search", debouncedSearch);
      return fetchApi(`/users?${params.toString()}`);
    },
    placeholderData: (prev) => prev,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetchApi(`/users/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      toast.success("User deleted permanently");
    },
    onError: (e: any) => toast.error(e.message || "Deletion failed"),
  });

  const filtered = data?.rows || [];
  const totalCount = data?.total ?? filtered.length;
  const totalPages = Math.max(1, data?.totalPages ?? Math.ceil(totalCount / limit));

  const stats = data?.stats;
  const globalTotal = stats?.total ?? totalCount;
  const todayCount = stats?.today ?? 0;
  const last7DaysCount = stats?.last7Days ?? 0;
  const last30DaysCount = stats?.last30Days ?? 0;

  return (

      <div className="max-w-7xl mx-auto space-y-6 pb-12">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="sub-label mb-1">User Management</p>
            <div className="flex items-center gap-3">
              <h1 className="section-header text-3xl">Users</h1>
              <span className="text-xs font-bold text-muted-foreground bg-muted/80 px-3 py-1 rounded-full border border-border">
                {globalTotal.toLocaleString()} Total
              </span>
            </div>
          </div>

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-muted text-xs font-bold text-foreground transition-all shadow-sm disabled:opacity-50 w-fit"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-primary" : "text-muted-foreground"}`} />
            <span>Refresh</span>
          </button>
        </header>

        {/* Executive Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="stat-card flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">{globalTotal.toLocaleString()}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">All Users</p>
            </div>
          </div>

          <div className="stat-card flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">{todayCount.toLocaleString()}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Today</p>
            </div>
          </div>

          <div className="stat-card flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <CalendarDays className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">{last7DaysCount.toLocaleString()}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Last 7 Days</p>
            </div>
          </div>

          <div className="stat-card flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black text-foreground">{last30DaysCount.toLocaleString()}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Last 30 Days</p>
            </div>
          </div>
        </div>

        {/* Control Bar: Date Range Filter & Search */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card/60 backdrop-blur-md p-2 rounded-2xl border border-border">
          <div className="flex flex-wrap items-center gap-2 px-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              <span>Date Range:</span>
            </div>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              className="px-2.5 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
            <span className="text-xs text-muted-foreground font-semibold">to</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className="px-2.5 py-1.5 rounded-xl bg-background border border-border text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/30"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-muted hover:bg-muted/80 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 px-1">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users by name, email, ID..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-background border border-border text-xs outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-2.5 py-2 rounded-xl bg-background border border-border text-xs font-semibold text-foreground outline-none cursor-pointer"
            >
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="glass-card rounded-2xl overflow-hidden shadow-sm border border-border/50">
          {/* Header row */}
          <div className="grid grid-cols-[1fr_1.1fr_0.5fr_0.65fr_0.65fr] gap-4 px-6 py-4 bg-muted/30 border-b border-border/50">
            {["Name", "Email", "Role", "Joined", "Actions"].map((h) => (
              <span
                key={h}
                className="text-[10px] font-black uppercase tracking-widest text-muted-foreground"
              >
                {h}
              </span>
            ))}
          </div>

          {isLoading && (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm font-semibold">Fetching user database...</p>
            </div>
          )}

          {!isLoading && filtered.length === 0 && (
            <div className="p-12 text-center text-muted-foreground text-sm font-medium flex flex-col items-center gap-2">
              <p>No users match your criteria.</p>
              {(debouncedSearch || startDate || endDate) && (
                <button
                  onClick={() => {
                    setSearch("");
                    setDebouncedSearch("");
                    setStartDate("");
                    setEndDate("");
                    setPage(1);
                  }}
                  className="mt-2 px-4 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary hover:text-white transition-all"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {!isLoading &&
            filtered.map((user, i) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                {/* Row */}
                <div
                  className={`grid grid-cols-[1fr_1.1fr_0.5fr_0.65fr_0.65fr] gap-4 px-6 py-4 transition-all cursor-pointer items-center group border-b border-border/30 ${
                    expandedUser === user.id
                      ? "bg-primary/5"
                      : "hover:bg-muted/30"
                  }`}
                  onClick={() =>
                    setExpandedUser(expandedUser === user.id ? null : user.id)
                  }
                >
                  {/* Name */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-xl flex-shrink-0 btn-primary shadow-none flex items-center justify-center text-white text-[10px] font-black group-hover:scale-110 transition-transform"
                    >
                      {(user.display_name || user.email)
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .substring(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate max-w-[120px]">
                        {user.display_name || "Anonymous"}
                      </p>
                      {user.is_verified && (
                        <span className="flex items-center gap-1 text-[8px] font-black text-blue-500 uppercase tracking-widest mt-0.5">
                          <BadgeCheck className="w-2.5 h-2.5" /> Verified
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Email */}
                  <span className="text-sm font-medium text-muted-foreground truncate">
                    {user.email}
                  </span>

                  {/* Role */}
                  <span className="text-[10px] font-bold text-foreground capitalize bg-foreground/5 px-2 py-0.5 rounded-lg w-fit">
                    {user.role}
                  </span>

                  {/* Date */}
                  <span className="text-xs font-semibold text-muted-foreground">
                    {format(new Date(user.created_at), "MMM d, yyyy")}
                  </span>

                  {/* Action & Chevron */}
                  <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => navigate(`/users/${user.id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary hover:text-white transition-all shadow-none"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedUser(expandedUser === user.id ? null : user.id)}
                      className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          expandedUser === user.id ? "rotate-180 text-primary" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Expanded Panel */}
                <AnimatePresence>
                  {expandedUser === user.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-6 ml-6 mr-6 mb-4 mt-1 rounded-[1.5rem] bg-white border border-border flex flex-col lg:flex-row gap-6 shadow-sm">
                        
                        {/* ── Left: User Info ── */}
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center gap-2 mb-2">
                            <UserCog className="w-4 h-4 text-primary" />
                            <h4 className="text-xs font-black uppercase tracking-widest text-foreground">
                              Quick Management
                            </h4>
                          </div>
                          <div className="grid grid-cols-2 gap-y-3 gap-x-6 text-[11px] font-medium text-muted-foreground">
                            <div>
                              <strong className="text-foreground uppercase tracking-widest text-[9px] mb-0.5 block opacity-50">
                                System ID
                              </strong>
                              <span className="font-mono text-[10px] select-all">{user.id}</span>
                            </div>
                            <div>
                              <strong className="text-foreground uppercase tracking-widest text-[9px] mb-0.5 block opacity-50">
                                Verification
                              </strong>
                              {user.is_verified ? "Authenticated" : "Unverified"}
                            </div>
                            <div>
                              <strong className="text-foreground uppercase tracking-widest text-[9px] mb-0.5 block opacity-50">
                                Role
                              </strong>
                              {user.role.toUpperCase()}
                            </div>
                            <div>
                              <strong className="text-foreground uppercase tracking-widest text-[9px] mb-0.5 block opacity-50">
                                Joined
                              </strong>
                              {format(new Date(user.created_at), "MMM d, yyyy")}
                            </div>
                          </div>
                        </div>

                        {/* ── Right: Action Buttons ── */}
                        <div className="flex flex-col gap-2 min-w-[220px]">
                          <button
                            onClick={() => navigate(`/users/${user.id}`)}
                            className="flex items-center justify-between px-4 py-2.5 rounded-xl btn-primary text-white text-[11px] font-black uppercase tracking-wider group shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all"
                          >
                            <span>Open User Details</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </button>


                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (
                                window.confirm(
                                  "Hard delete this user? This cannot be undone."
                                )
                              )
                                deleteMutation.mutate(user.id);
                            }}
                            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-muted hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors group"
                          >
                            <span className="text-[10px] font-bold">Delete Account</span>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}

          {/* Table Footer / Pagination */}
          <div className="px-6 py-4 bg-muted/20 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground font-semibold">
              {totalCount === 0
                ? "Showing 0 of 0 users"
                : `Showing ${(page - 1) * limit + 1} to ${Math.min(page * limit, totalCount)} of ${totalCount.toLocaleString()} users`}
            </span>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-foreground transition-all shadow-sm"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .reduce<(number | "ellipsis")[]>((acc, p, i, arr) => {
                    if (i > 0 && p - arr[i - 1] > 1) acc.push("ellipsis");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === "ellipsis" ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-muted-foreground font-semibold">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => setPage(item)}
                        className={`min-w-[32px] h-8 px-2.5 rounded-xl font-bold transition-all ${
                          page === item
                            ? "bg-primary text-white shadow-sm shadow-primary/25"
                            : "border border-border bg-card hover:bg-muted text-foreground"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-foreground transition-all shadow-sm"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

  );
};

export default UsersPage;
