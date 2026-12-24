import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Copy,
  Edit3,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  carouselAdminApi,
  type CarouselTemplateSummary,
} from "@/lib/carouselAdminApi";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STATUS_BADGE: Record<string, string> = {
  published: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  draft: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  review: "bg-sky-500/15 text-sky-600 border-sky-500/30",
  hidden: "bg-slate-500/15 text-slate-600 border-slate-500/30",
  archived: "bg-rose-500/15 text-rose-600 border-rose-500/30",
};

export default function CarouselTemplatesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [premiumFilter, setPremiumFilter] = useState("all");
  const [sortBy, setSortBy] = useState("updated");

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState<string>("");
  const [newDescription, setNewDescription] = useState("");
  const [newIsPremium, setNewIsPremium] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["carousel-admin-categories"],
    queryFn: carouselAdminApi.listCategories,
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      "carousel-admin-templates",
      search,
      statusFilter,
      categoryFilter,
      premiumFilter,
      sortBy,
    ],
    queryFn: () =>
      carouselAdminApi.listTemplates({
        search,
        status: statusFilter,
        category: categoryFilter,
        premium: premiumFilter,
        sort: sortBy,
        limit: 40,
      }),
  });

  const createMutation = useMutation({
    mutationFn: carouselAdminApi.createTemplate,
    onSuccess: (created) => {
      toast.success("Carousel template draft created");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
      setCreateOpen(false);
      setNewName("");
      setNewSlug("");
      setSlugTouched(false);
      setNewDescription("");
      navigate(`/carousel-templates/${created.id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const duplicateMutation = useMutation({
    mutationFn: carouselAdminApi.duplicateTemplate,
    onSuccess: () => {
      toast.success("Template duplicated as new draft");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, restore }: { id: string; restore: boolean }) =>
      restore ? carouselAdminApi.restoreTemplate(id) : carouselAdminApi.archiveTemplate(id),
    onSuccess: (_, vars) => {
      toast.success(vars.restore ? "Template restored to draft" : "Template archived");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: carouselAdminApi.deleteTemplate,
    onSuccess: () => {
      toast.success("Template deleted");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const items: CarouselTemplateSummary[] = data?.items ?? [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Carousel Template Builder</h1>
          <p className="text-sm text-muted-foreground">
            Create, author, validate, version, and publish Memory Carousel templates.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Carousel Template
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, slug, or author..."
            className="pl-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="review">Review</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="hidden">Hidden</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <Select value={premiumFilter} onValueChange={setPremiumFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Pricing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Pricing</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="true">Premium</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger>
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="updated">Recently Updated</SelectItem>
              <SelectItem value="created">Recently Created</SelectItem>
              <SelectItem value="name">Name (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Template Grid */}
      {isLoading ? (
        <div className="flex h-56 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <p className="font-medium">No carousel templates match your filters.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a new template draft to start designing in the visual builder.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{tpl.name}</h3>
                    <p className="truncate font-mono text-xs text-muted-foreground">
                      /{tpl.slug}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={STATUS_BADGE[tpl.status] || STATUS_BADGE.draft}
                  >
                    {tpl.status}
                  </Badge>
                </div>

                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {tpl.description || "No description provided."}
                </p>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge variant="secondary">v{tpl.version}</Badge>
                  {tpl.category_name && <Badge variant="outline">{tpl.category_name}</Badge>}
                  <Badge variant="outline">{tpl.is_premium ? "Premium" : "Free"}</Badge>
                  <span className="ml-auto text-muted-foreground">
                    {tpl.used_count} uses
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button
                  size="sm"
                  className="flex-1 gap-1.5"
                  onClick={() => navigate(`/carousel-templates/${tpl.id}`)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Open Builder
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => duplicateMutation.mutate(tpl.id)}
                  title="Duplicate template"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    archiveMutation.mutate({
                      id: tpl.id,
                      restore: tpl.status === "archived",
                    })
                  }
                  title={tpl.status === "archived" ? "Restore template" : "Archive template"}
                >
                  {tpl.status === "archived" ? (
                    <RotateCcw className="h-3.5 w-3.5" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    if (window.confirm(`Delete "${tpl.name}" permanently?`)) {
                      deleteMutation.mutate(tpl.id);
                    }
                  }}
                  title="Delete template"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Carousel Template</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Template Name</Label>
              <Input
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (!slugTouched) setNewSlug(slugify(e.target.value));
                }}
                placeholder="e.g. Birthday Love Moments"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input
                value={newSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setNewSlug(e.target.value);
                }}
                placeholder="birthday-love-moments"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={newCategoryId} onValueChange={setNewCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Short Description</Label>
              <Textarea
                rows={3}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Describe this carousel template..."
              />
            </div>

            <div className="flex items-center justify-between">
              <Label>Premium Template</Label>
              <Switch checked={newIsPremium} onCheckedChange={setNewIsPremium} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newName.trim() || createMutation.isPending}
              onClick={() =>
                createMutation.mutate({
                  name: newName.trim(),
                  slug: newSlug.trim() || undefined,
                  categoryId: newCategoryId || null,
                  description: newDescription,
                  isPremium: newIsPremium,
                })
              }
            >
              {createMutation.isPending ? "Creating..." : "Create Draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
