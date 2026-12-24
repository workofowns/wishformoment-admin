import { API_BASE, fetchApi } from "./api";

export type CarouselTemplateStatus =
  | "draft"
  | "review"
  | "published"
  | "hidden"
  | "archived";

export interface CarouselCategoryItem {
  id: string;
  name: string;
  slug: string;
}

export interface CarouselTemplateSummary {
  id: string;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  slug: string;
  name: string;
  description: string;
  thumbnail_url: string;
  is_premium: boolean;
  is_featured: boolean;
  is_trending: boolean;
  is_active: boolean;
  status: CarouselTemplateStatus;
  version: string;
  tags: string[];
  author: string;
  language: string;
  internal_notes?: string;
  used_count: number;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  template_json?: Record<string, unknown>;
}

export interface CarouselTemplateVersion {
  id: string;
  version: string;
  status: string;
  notes: string;
  created_at: string;
}

export interface CarouselAuditLog {
  id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface CarouselValidationReport {
  valid: boolean;
  errors: Array<{ level: string; code: string; message: string; elementId?: string }>;
  warnings: Array<{ level: string; code: string; message: string; elementId?: string }>;
  stats: {
    pageCount: number;
    elementCount: number;
    editableCount: number;
    placeholderCount: number;
    assetCount: number;
  };
}

export const FRONTEND_BUILDER_BASE =
  import.meta.env.VITE_FRONTEND_URL || "http://localhost:3000";

export const carouselAdminApi = {
  async listCategories(): Promise<CarouselCategoryItem[]> {
    const res = await fetch(`${API_BASE}/api/carousel/categories`);
    if (!res.ok) return [];
    return res.json();
  },

  listTemplates(params: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
    premium?: string;
    search?: string;
    sort?: string;
  }): Promise<{
    items: CarouselTemplateSummary[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.category && params.category !== "all") qs.set("category", params.category);
    if (params.premium && params.premium !== "all") qs.set("premium", params.premium);
    if (params.search) qs.set("search", params.search);
    if (params.sort) qs.set("sort", params.sort);
    return fetchApi(`/carousel/templates?${qs.toString()}`);
  },

  getTemplate(id: string): Promise<{
    template: CarouselTemplateSummary;
    versions: CarouselTemplateVersion[];
    auditLogs: CarouselAuditLog[];
  }> {
    return fetchApi(`/carousel/templates/${id}`);
  },

  createTemplate(payload: {
    name: string;
    slug?: string;
    categoryId?: string | null;
    description?: string;
    thumbnailUrl?: string;
    isPremium?: boolean;
    author?: string;
    language?: string;
  }): Promise<CarouselTemplateSummary> {
    return fetchApi("/carousel/templates", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateTemplate(
    id: string,
    patch: Partial<{
      name: string;
      slug: string;
      categoryId: string | null;
      description: string;
      thumbnailUrl: string;
      isPremium: boolean;
      isFeatured: boolean;
      status: CarouselTemplateStatus;
      tags: string[];
      author: string;
      language: string;
      internalNotes: string;
    }>
  ): Promise<CarouselTemplateSummary> {
    return fetchApi(`/carousel/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  duplicateTemplate(id: string): Promise<CarouselTemplateSummary> {
    return fetchApi(`/carousel/templates/${id}/duplicate`, { method: "POST" });
  },

  archiveTemplate(id: string): Promise<CarouselTemplateSummary> {
    return fetchApi(`/carousel/templates/${id}/archive`, { method: "POST" });
  },

  restoreTemplate(id: string): Promise<CarouselTemplateSummary> {
    return fetchApi(`/carousel/templates/${id}/restore`, { method: "POST" });
  },

  deleteTemplate(id: string): Promise<{ deleted: boolean }> {
    return fetchApi(`/carousel/templates/${id}`, { method: "DELETE" });
  },

  validateTemplate(id: string): Promise<CarouselValidationReport> {
    return fetchApi(`/carousel/templates/${id}/validate`, { method: "POST" });
  },

  publishTemplate(
    id: string,
    payload: { bump?: "patch" | "minor" | "major"; notes?: string }
  ): Promise<{ template: CarouselTemplateSummary; validation: CarouselValidationReport }> {
    return fetchApi(`/carousel/templates/${id}/publish`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  rollbackTemplate(id: string, versionId: string): Promise<CarouselTemplateSummary> {
    return fetchApi(`/carousel/templates/${id}/rollback`, {
      method: "POST",
      body: JSON.stringify({ versionId }),
    });
  },

  packageTemplate(id: string): Promise<Record<string, unknown>> {
    return fetchApi(`/carousel/templates/${id}/package`, { method: "POST" });
  },

  // ── Phase 04: Operations, Projects, Categories & Audit Logs ──
  getOverview(): Promise<{
    templates: { total: number; published: number; draft: number; archived: number };
    projects: { total: number; exported: number; draft: number };
    assets: { total: number; totalBytes: number };
    exports: { total: number };
    recentActivity: Array<{
      id: string;
      template_id: string | null;
      action: string;
      details: Record<string, unknown>;
      created_at: string;
      template_name: string | null;
    }>;
  }> {
    return fetchApi("/carousel/overview");
  },

  listProjects(params: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{
    items: Array<{
      id: string;
      title: string;
      status: string;
      version: number;
      user_email: string | null;
      user_name: string | null;
      template_name: string | null;
      updated_at: string;
    }>;
    total: number;
  }> {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.search) qs.set("search", params.search);
    return fetchApi(`/carousel/projects?${qs.toString()}`);
  },

  listAuditLogs(params: {
    page?: number;
    limit?: number;
    action?: string;
    search?: string;
  }): Promise<{
    items: Array<{
      id: string;
      action: string;
      template_name: string | null;
      actor_email: string | null;
      details: Record<string, unknown>;
      created_at: string;
    }>;
    total: number;
  }> {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.action && params.action !== "all") qs.set("action", params.action);
    if (params.search) qs.set("search", params.search);
    return fetchApi(`/carousel/audit-logs?${qs.toString()}`);
  },

  listAllCategories(): Promise<
    Array<{
      id: string;
      name: string;
      slug: string;
      sort_order: number;
      is_active: boolean;
      template_count: number;
    }>
  > {
    return fetchApi("/carousel/categories");
  },

  createCategory(payload: {
    name: string;
    slug?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) {
    return fetchApi("/carousel/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateCategory(
    id: string,
    patch: { name?: string; slug?: string; sortOrder?: number; isActive?: boolean }
  ) {
    return fetchApi(`/carousel/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  deleteCategory(id: string) {
    return fetchApi(`/carousel/categories/${id}`, { method: "DELETE" });
  },
};
