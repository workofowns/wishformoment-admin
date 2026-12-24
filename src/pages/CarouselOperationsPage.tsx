import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  FolderKanban,
  HardDrive,
  Layers,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { carouselAdminApi } from "@/lib/carouselAdminApi";

export default function CarouselOperationsPage() {
  const queryClient = useQueryClient();
  const [projectSearch, setProjectSearch] = useState("");
  const [projectStatus, setProjectStatus] = useState("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");

  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ["carousel-admin-overview"],
    queryFn: carouselAdminApi.getOverview,
  });

  const { data: projectsData, isLoading: loadingProjects } = useQuery({
    queryKey: ["carousel-admin-projects", projectSearch, projectStatus],
    queryFn: () =>
      carouselAdminApi.listProjects({
        search: projectSearch,
        status: projectStatus,
        limit: 30,
      }),
  });

  const { data: categories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ["carousel-admin-all-categories"],
    queryFn: carouselAdminApi.listAllCategories,
  });

  const { data: auditData, isLoading: loadingAudit } = useQuery({
    queryKey: ["carousel-admin-audit-logs", auditSearch],
    queryFn: () =>
      carouselAdminApi.listAuditLogs({
        search: auditSearch,
        limit: 40,
      }),
  });

  const createCategoryMutation = useMutation({
    mutationFn: carouselAdminApi.createCategory,
    onSuccess: () => {
      toast.success("Carousel category created");
      setNewCategoryName("");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-all-categories"] });
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-categories"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      carouselAdminApi.updateCategory(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-all-categories"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: carouselAdminApi.deleteCategory,
    onSuccess: () => {
      toast.success("Category deleted");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-all-categories"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Carousel Operations</h1>
        <p className="text-sm text-muted-foreground">
          Monitor Memory Carousel usage, customer projects, categories, and audit logs.
        </p>
      </div>

      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList>
          <TabsTrigger value="overview">Overview & Health</TabsTrigger>
          <TabsTrigger value="projects">Customer Projects</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {loadingOverview || !overview ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Templates</span>
                    <Layers className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-2xl font-bold">{overview.templates.total}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {overview.templates.published} published · {overview.templates.draft} draft
                  </p>
                </div>

                <div className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Customer Projects</span>
                    <FolderKanban className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-2xl font-bold">{overview.projects.total}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {overview.projects.exported} exported · {overview.projects.draft} draft
                  </p>
                </div>

                <div className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Total Exports</span>
                    <Activity className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-2xl font-bold">{overview.exports.total}</p>
                  <p className="mt-1 text-xs text-muted-foreground">PNG & ZIP downloads</p>
                </div>

                <div className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Uploaded Assets</span>
                    <HardDrive className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-2xl font-bold">{overview.assets.total}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(overview.assets.totalBytes / (1024 * 1024)).toFixed(2)} MB stored
                  </p>
                </div>
              </div>

              <div className="rounded-xl border bg-card p-5 space-y-3">
                <h2 className="font-semibold">Recent Carousel Activity</h2>
                {overview.recentActivity.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {overview.recentActivity.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono">
                            {item.action}
                          </Badge>
                          <span className="font-medium">
                            {item.template_name || "Platform"}
                          </span>
                        </div>
                        <span className="text-muted-foreground">
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="projects" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search by project title, user email, or template..."
                className="pl-9"
              />
            </div>
            <Select value={projectStatus} onValueChange={setProjectStatus}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="exported">Exported</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loadingProjects ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : (
            <div className="rounded-xl border bg-card divide-y">
              {(projectsData?.items ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No customer carousel projects found.
                </p>
              ) : (
                (projectsData?.items ?? []).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{p.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.user_email || "Unknown user"} · Template:{" "}
                        {p.template_name || "Custom"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{p.status}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(p.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex gap-2 max-w-md">
            <Input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name (e.g. Anniversary)"
            />
            <Button
              disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
              onClick={() =>
                createCategoryMutation.mutate({ name: newCategoryName.trim() })
              }
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>

          {loadingCategories ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : (
            <div className="rounded-xl border bg-card divide-y">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      /{c.slug} · {c.template_count} template(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span>Active</span>
                      <Switch
                        checked={c.is_active}
                        onCheckedChange={(checked) =>
                          toggleCategoryMutation.mutate({ id: c.id, isActive: checked })
                        }
                      />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm(`Delete category "${c.name}"?`)) {
                          deleteCategoryMutation.mutate(c.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Filter audit logs by action or template..."
              className="pl-9"
            />
          </div>

          {loadingAudit ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : (
            <div className="rounded-xl border bg-card divide-y">
              {(auditData?.items ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No audit events found.
                </p>
              ) : (
                (auditData?.items ?? []).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-3.5 w-3.5 text-primary" />
                      <span className="font-mono font-semibold">{log.action}</span>
                      {log.template_name && (
                        <Badge variant="secondary">{log.template_name}</Badge>
                      )}
                      {log.actor_email && (
                        <span className="text-muted-foreground">by {log.actor_email}</span>
                      )}
                    </div>
                    <span className="text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
