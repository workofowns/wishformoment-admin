import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  History,
  Loader2,
  Package,
  Rocket,
  Save,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  FRONTEND_BUILDER_BASE,
  carouselAdminApi,
  type CarouselTemplateStatus,
  type CarouselValidationReport,
} from "@/lib/carouselAdminApi";

export default function CarouselTemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [status, setStatus] = useState<CarouselTemplateStatus>("draft");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [author, setAuthor] = useState("WishForMoment");
  const [language, setLanguage] = useState("en");
  const [tagsInput, setTagsInput] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const [bump, setBump] = useState<"patch" | "minor" | "major">("patch");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [validation, setValidation] = useState<CarouselValidationReport | null>(null);
  const [packageManifest, setPackageManifest] = useState<Record<string, unknown> | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["carousel-admin-categories"],
    queryFn: carouselAdminApi.listCategories,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["carousel-admin-template", id],
    queryFn: () => carouselAdminApi.getTemplate(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    const tpl = data?.template;
    if (!tpl) return;
    setName(tpl.name);
    setSlug(tpl.slug);
    setCategoryId(tpl.category_id || "");
    setStatus(tpl.status);
    setDescription(tpl.description || "");
    setThumbnailUrl(tpl.thumbnail_url || "");
    setAuthor(tpl.author || "WishForMoment");
    setLanguage(tpl.language || "en");
    setTagsInput((tpl.tags || []).join(", "));
    setInternalNotes(tpl.internal_notes || "");
    setIsPremium(tpl.is_premium);
    setIsFeatured(tpl.is_featured);
  }, [data]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "CAROUSEL_TEMPLATE_SAVED" && event.data?.templateId === id) {
        queryClient.invalidateQueries({ queryKey: ["carousel-admin-template", id] });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id, queryClient]);

  const saveMetaMutation = useMutation({
    mutationFn: () =>
      carouselAdminApi.updateTemplate(id!, {
        name,
        slug,
        categoryId: categoryId || null,
        status,
        description,
        thumbnailUrl,
        author,
        language,
        tags: tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        internalNotes,
        isPremium,
        isFeatured,
      }),
    onSuccess: () => {
      toast.success("Template metadata saved");
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-template", id] });
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const validateMutation = useMutation({
    mutationFn: () => carouselAdminApi.validateTemplate(id!),
    onSuccess: (report) => {
      setValidation(report);
      if (report.valid) {
        toast.success("Template passed validation");
      } else {
        toast.error(`Validation failed with ${report.errors.length} error(s)`);
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const publishMutation = useMutation({
    mutationFn: () => carouselAdminApi.publishTemplate(id!, { bump, notes: releaseNotes }),
    onSuccess: (res) => {
      setValidation(res.validation);
      setReleaseNotes("");
      toast.success(`Published v${res.template.version}`);
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-template", id] });
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-templates"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rollbackMutation = useMutation({
    mutationFn: (versionId: string) => carouselAdminApi.rollbackTemplate(id!, versionId),
    onSuccess: (tpl) => {
      toast.success(`Rolled back to v${tpl.version}`);
      queryClient.invalidateQueries({ queryKey: ["carousel-admin-template", id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const packageMutation = useMutation({
    mutationFn: () => carouselAdminApi.packageTemplate(id!),
    onSuccess: (manifest) => {
      setPackageManifest(manifest);
      toast.success("Package manifest generated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const adminToken = localStorage.getItem("adminToken") || "";
  const builderUrl = `${FRONTEND_BUILDER_BASE}/en/carousel/admin-builder/${id}?token=${encodeURIComponent(adminToken)}`;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate("/carousel-templates")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{data.template.name}</h1>
              <Badge variant="secondary">v{data.template.version}</Badge>
              <Badge variant="outline">{data.template.status}</Badge>
            </div>
            <p className="font-mono text-xs text-muted-foreground">/{data.template.slug}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => window.open(builderUrl, "_blank", "noopener,noreferrer")}
            className="gap-1.5"
          >
            <ExternalLink className="h-4 w-4" />
            Builder Tab
          </Button>
          <Button
            onClick={() => saveMetaMutation.mutate()}
            disabled={saveMetaMutation.isPending}
            className="gap-1.5"
          >
            <Save className="h-4 w-4" />
            Save Metadata
          </Button>
        </div>
      </div>

      <Tabs defaultValue="builder" className="space-y-4">
        <TabsList>
          <TabsTrigger value="builder">Visual Builder</TabsTrigger>
          <TabsTrigger value="metadata">Metadata & Lifecycle</TabsTrigger>
          <TabsTrigger value="publish">Validation & Publishing</TabsTrigger>
          <TabsTrigger value="package">Packaging & Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="rounded-xl border overflow-hidden bg-slate-950">
          <iframe
            src={builderUrl}
            title="Carousel Visual Template Builder"
            className="h-[78vh] w-full border-0"
          />
        </TabsContent>

        <TabsContent value="metadata" className="rounded-xl border bg-card p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Template Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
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
              <Label>Lifecycle Status</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as CarouselTemplateStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="review">In Review</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Author</Label>
              <Input value={author} onChange={(e) => setAuthor(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Language</Label>
              <Input value={language} onChange={(e) => setLanguage(e.target.value)} />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Thumbnail URL</Label>
              <Input
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Tags (comma-separated)</Label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="minimal, modern, birthday"
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label>Internal Notes</Label>
              <Textarea
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 border-t pt-4">
            <div className="flex items-center gap-2">
              <Switch checked={isPremium} onCheckedChange={setIsPremium} />
              <Label>Premium Template</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              <Label>Featured</Label>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="publish" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Validation Pipeline
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => validateMutation.mutate()}
                  disabled={validateMutation.isPending}
                >
                  Run Validation
                </Button>
              </div>

              {validation ? (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    {validation.valid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-500" />
                    )}
                    {validation.valid ? "Ready to Publish" : "Blocked by Errors"}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <span>Pages: {validation.stats.pageCount}</span>
                    <span>Elements: {validation.stats.elementCount}</span>
                    <span>Editable: {validation.stats.editableCount}</span>
                  </div>
                  {validation.errors.map((err, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-600"
                    >
                      [{err.code}] {err.message}
                    </div>
                  ))}
                  {validation.warnings.map((w, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-600"
                    >
                      [{w.code}] {w.message}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Run validation to verify pages, editable fields, assets, and metadata before publishing.
                </p>
              )}
            </div>

            <div className="rounded-xl border bg-card p-6 space-y-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Rocket className="h-4 w-4 text-primary" />
                Publish New Release
              </h2>
              <div className="space-y-1.5">
                <Label>Version Bump</Label>
                <Select value={bump} onValueChange={(v) => setBump(v as "patch" | "minor" | "major")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="patch">Patch (e.g. 1.0.0 → 1.0.1)</SelectItem>
                    <SelectItem value="minor">Minor (e.g. 1.0.0 → 1.1.0)</SelectItem>
                    <SelectItem value="major">Major (e.g. 1.0.0 → 2.0.0)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Release Notes</Label>
                <Input
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  placeholder="Initial release / layout adjustments..."
                />
              </div>
              <Button
                className="w-full gap-2"
                onClick={() => publishMutation.mutate()}
                disabled={publishMutation.isPending}
              >
                <Rocket className="h-4 w-4" />
                {publishMutation.isPending ? "Publishing..." : "Validate & Publish"}
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-6 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <History className="h-4 w-4 text-primary" />
              Version History & Rollback
            </h2>
            {data.versions.length === 0 ? (
              <p className="text-xs text-muted-foreground">No published versions yet.</p>
            ) : (
              <div className="space-y-2">
                {data.versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <span className="font-mono font-semibold">v{v.version}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{v.notes}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">
                        {new Date(v.created_at).toLocaleString()}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => rollbackMutation.mutate(v.id)}
                        disabled={rollbackMutation.isPending}
                      >
                        Rollback
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="package" className="space-y-6">
          <div className="rounded-xl border bg-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Template Packaging & Manifest
              </h2>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => packageMutation.mutate()}
                  disabled={packageMutation.isPending}
                >
                  Generate Package
                </Button>
                {packageManifest && (
                  <Button
                    size="sm"
                    onClick={() => {
                      const blob = new Blob(
                        [JSON.stringify(packageManifest.templateJson || packageManifest, null, 2)],
                        { type: "application/json" }
                      );
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${data.template.slug}.template.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download JSON
                  </Button>
                )}
              </div>
            </div>

            {packageManifest ? (
              <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-200">
                {JSON.stringify(packageManifest.files, null, 2)}
              </pre>
            ) : (
              <p className="text-xs text-muted-foreground">
                Generate a package manifest to verify asset integrity and download the production template JSON.
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-6 space-y-3">
            <h2 className="font-semibold">Audit Logs</h2>
            {data.auditLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No audit events recorded.</p>
            ) : (
              <div className="space-y-2">
                {data.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-semibold">{log.action}</span>
                    <span className="text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
