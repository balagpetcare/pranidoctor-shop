import { ApiError } from "@/lib/medicines/api";

import type {
  Audience,
  Brand,
  BrandList,
  BrandOption,
  CategoriesMeta,
  ImportResult,
  ProductCategory,
  ProductDetail,
  ProductInput,
  ProductList,
  ProductImage,
  ProductSource,
  ProductVariant,
  SourceInput,
  VariantInput,
  ProductStats,
  SuggestResult,
  BulkAction,
  BulkResult,
  Analytics,
  AuditList,
} from "./types";

type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/admin/${path}`, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    throw new ApiError("NETWORK", "Could not reach the server", 0);
  }
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new ApiError("UNAUTHORIZED", "Not signed in", 401);
  }
  let body: Envelope<T> | null = null;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    body = null;
  }
  if (!body || typeof body !== "object" || !("ok" in body)) {
    throw new ApiError("BAD_RESPONSE", "Unexpected server response", res.status);
  }
  if (!body.ok) throw new ApiError(body.error.code, body.error.message, res.status);
  return body.data;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export type ProductQuery = {
  q: string;
  status: "active" | "blocked" | "archived" | "all";
  categoryId: string;
  brandId: string;
  audience: "" | Audience;
  /** quick filters: only the products that need attention */
  review: boolean;
  uncategorized: boolean;
  noBrand: boolean;
  noImage: boolean;
  noPrice: boolean;
  unverified: boolean;
  stock: "" | "in" | "out";
  site: string;
  sort: "name" | "newest" | "updated";
  page: number;
  pageSize: number;
};

export function listProducts(f: ProductQuery): Promise<ProductList> {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.categoryId) sp.set("categoryId", f.categoryId);
  if (f.brandId) sp.set("brandId", f.brandId);
  if (f.audience) sp.set("audience", f.audience);
  if (f.review) sp.set("review", "1");
  if (f.uncategorized) sp.set("uncategorized", "1");
  if (f.noBrand) sp.set("noBrand", "1");
  if (f.noImage) sp.set("noImage", "1");
  if (f.noPrice) sp.set("noPrice", "1");
  if (f.unverified) sp.set("unverified", "1");
  if (f.stock) sp.set("stock", f.stock);
  if (f.site) sp.set("site", f.site);
  sp.set("sort", f.sort);
  sp.set("status", f.status);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<ProductList>(`catalog-products?${sp.toString()}`);
}

export const getProductStats = () => call<ProductStats>("catalog-product-stats");
export const getProduct = (id: string) => call<ProductDetail>(`catalog-products/${encodeURIComponent(id)}`);
export const createProduct = (body: ProductInput) => call<{ id: string }>("catalog-products", send("POST", body));
export const updateProduct = (id: string, body: Partial<ProductInput> & { archived?: boolean; contentVerified?: boolean }) =>
  call<unknown>(`catalog-products/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteProduct = (id: string) => call<unknown>(`catalog-products/${encodeURIComponent(id)}`, send("DELETE"));

export const addVariant = (productId: string, body: VariantInput) =>
  call<ProductVariant>(`catalog-products/${encodeURIComponent(productId)}/variants`, send("POST", body));
export const updateVariant = (id: string, body: Partial<VariantInput>) =>
  call<unknown>(`catalog-product-variants/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteVariant = (id: string) => call<unknown>(`catalog-product-variants/${encodeURIComponent(id)}`, send("DELETE"));

export const addSource = (productId: string, body: SourceInput) =>
  call<ProductSource>(`catalog-products/${encodeURIComponent(productId)}/sources`, send("POST", body));
export const updateSource = (id: string, body: Partial<SourceInput>) =>
  call<unknown>(`catalog-product-sources/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteSource = (id: string) => call<unknown>(`catalog-product-sources/${encodeURIComponent(id)}`, send("DELETE"));

export const addImage = (productId: string, body: { sourceUrl: string; variantId?: string | null }) =>
  call<ProductImage>(`catalog-products/${encodeURIComponent(productId)}/images`, send("POST", body));
export const reorderImages = (productId: string, ids: string[]) =>
  call<unknown>(`catalog-products/${encodeURIComponent(productId)}/images/reorder`, send("POST", { ids }));
export const updateImage = (
  id: string,
  body: { sourceUrl?: string; variantId?: string | null; isCover?: boolean },
) => call<unknown>(`catalog-product-images/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteImage = (id: string) => call<unknown>(`catalog-product-images/${encodeURIComponent(id)}`, send("DELETE"));

export const getCategories = () => call<CategoriesMeta>("catalog-product-categories");
export const createCategory = (body: {
  code: string;
  nameEn: string;
  nameBn?: string | null;
  parentId?: string | null;
  scope?: Audience | null;
  sortOrder?: number;
  isActive?: boolean;
}) => call<ProductCategory>("catalog-product-categories", send("POST", body));
export const updateCategory = (
  id: string,
  body: Partial<Omit<ProductCategory, "id" | "code" | "_count">>,
) => call<unknown>(`catalog-product-categories/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteCategory = (id: string) => call<unknown>(`catalog-product-categories/${encodeURIComponent(id)}`, send("DELETE"));

export const importJson = (products: unknown[], dryRun: boolean) =>
  call<ImportResult>("catalog-product-import", send("POST", { dryRun, products }));
export const importCsv = (csv: string, dryRun: boolean) =>
  call<ImportResult>("catalog-product-import-csv", send("POST", { dryRun, csv }));

export const getBrandOptions = () => call<BrandOption[]>("catalog-brands?options=1");
export function listBrands(f: { q: string; status: "all" | "active" | "hidden"; sort: "name" | "products"; page: number; pageSize: number }): Promise<BrandList> {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  sp.set("status", f.status);
  sp.set("sort", f.sort);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<BrandList>(`catalog-brands?${sp.toString()}`);
}
export type BrandInput = {
  name: string;
  nameBn?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  notes?: string | null;
  isActive?: boolean;
};
export const createBrand = (body: BrandInput) => call<Brand>("catalog-brands", send("POST", body));
export const updateBrand = (id: string, body: Partial<BrandInput>) =>
  call<Brand>(`catalog-brands/${encodeURIComponent(id)}`, send("PATCH", body));
export const deleteBrand = (id: string) => call<unknown>(`catalog-brands/${encodeURIComponent(id)}`, send("DELETE"));
export const mergeBrands = (sourceId: string, targetId: string) =>
  call<{ moved: number }>("catalog-brand-merge", send("POST", { sourceId, targetId }));

export const suggestProducts = (q: string, signal?: AbortSignal) =>
  call<SuggestResult>(`catalog-product-suggest?q=${encodeURIComponent(q)}`, signal ? { signal } : undefined);
export const bulkProducts = (body: { ids: string[]; action: BulkAction; categoryId?: string | null; brandId?: string | null }) =>
  call<BulkResult>("catalog-product-bulk", send("POST", body));
export const getAnalytics = () => call<Analytics>("catalog-product-analytics");
export function listAudit(f: { entity: string; action: string; page: number; pageSize: number }): Promise<AuditList> {
  const sp = new URLSearchParams();
  if (f.entity) sp.set("entity", f.entity);
  if (f.action) sp.set("action", f.action);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<AuditList>(`catalog-product-audit?${sp.toString()}`);
}
