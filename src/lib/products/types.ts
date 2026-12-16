export type Audience = "PET" | "VET" | "FARM";
export type StockStatus = "IN_STOCK" | "OUT_OF_STOCK" | "UNKNOWN";
/** Money comes back from Prisma Decimal as a string (or null). */
export type Money = string | null;

export type ProductCategory = {
  id: string;
  code: string;
  parentId: string | null;
  nameEn: string;
  nameBn: string | null;
  scope: Audience | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number; children: number; productLinks: number };
};
export type CategoriesMeta = { categories: ProductCategory[]; productCount: number };

export type Brand = {
  id: string;
  name: string;
  nameBn: string | null;
  website: string | null;
  logoUrl: string | null;
  notes: string | null;
  isActive: boolean;
  _count: { products: number };
};
export type BrandStats = { all: number; active: number; hidden: number; productsWithoutBrand: number };
export type BrandList = { total: number; page: number; pageSize: number; items: Brand[]; stats: BrandStats };
export type BrandOption = { id: string; name: string };

export type ProductListItem = {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string | null;
  brand: string | null;
  audience: Audience | null;
  archivedAt: string | null;
  isActive: boolean;
  category: { id: string; nameEn: string } | null;
  needsReview: boolean;
  contentVerifiedAt: string | null;
  _count: { variants: number; sources: number; images: number; categoryLinks: number };
  images: { sourceUrl: string; publicUrl: string | null }[];
  sellMin: number | null;
  sellMax: number | null;
  /** lowest / highest price among the active source links */
  sourceMin: number | null;
  sourceMax: number | null;
  inStock: boolean;
  sites: string[];
};
export type ProductStats = {
  total: number;
  archived: number;
  review: number;
  uncategorized: number;
  noBrand: number;
  noImage: number;
  unverified: number;
  outOfStock: number;
  blocked: number;
  noPrice: number;
  sites: { siteName: string; offers: number }[];
};
export type ProductList = { total: number; page: number; pageSize: number; items: ProductListItem[] };

export type ProductVariant = {
  id: string;
  productId: string;
  code: string;
  name: string;
  sku: string | null;
  packSize: string | null;
  packUnit: string | null;
  strength: string | null;
  sellPriceBdt: Money;
  stockStatus: StockStatus | null;
  isActive: boolean;
  _count: { sources: number; images: number };
};

export type ProductSource = {
  id: string;
  productId: string;
  variantId: string | null;
  siteName: string;
  url: string;
  sourceProductId: string | null;
  priceBdt: Money;
  origPriceBdt: Money;
  availability: string | null;
  lastSeenAt: string | null;
  isActive: boolean;
};

export type ProductImage = {
  id: string;
  productId: string;
  variantId: string | null;
  sourceUrl: string;
  storageStatus: string;
  r2Key: string | null;
  publicUrl: string | null;
  sortOrder: number;
  isCover: boolean;
};

export type ProductDetail = {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string | null;
  brand: string | null;
  brandId: string | null;
  manufacturer: string | null;
  categoryId: string | null;
  audience: Audience | null;
  description: string | null;
  notes: string | null;
  shortDescription: string | null;
  longDescription: string | null;
  uses: string | null;
  ingredients: string | null;
  instructions: string | null;
  warnings: string | null;
  contraindications: string | null;
  contentVerifiedAt: string | null;
  matchMethod: string | null;
  matchConfidence: string | null;
  needsReview: boolean;
  isActive: boolean;
  archivedAt: string | null;
  category: { id: string; code: string; nameEn: string } | null;
  categoryLinks: { categoryId: string; category: { id: string; code: string; nameEn: string } }[];
  variants: ProductVariant[];
  sources: (ProductSource & { prices: { priceBdt: Money; recordedAt: string }[] })[];
  images: ProductImage[];
  audit: unknown;
};

export type ProductInput = {
  code?: string;
  nameEn: string;
  nameBn?: string | null;
  brand?: string | null;
  manufacturer?: string | null;
  categoryId?: string | null;
  audience?: Audience | null;
  categoryIds?: string[];
  description?: string | null;
  notes?: string | null;
  shortDescription?: string | null;
  longDescription?: string | null;
  uses?: string | null;
  ingredients?: string | null;
  instructions?: string | null;
  warnings?: string | null;
  contraindications?: string | null;
  needsReview?: boolean;
  isActive?: boolean;
};

export type VariantInput = {
  code?: string;
  name: string;
  sku?: string | null;
  packSize?: string | null;
  packUnit?: string | null;
  strength?: string | null;
  sellPriceBdt?: number | null;
  stockStatus?: StockStatus | null;
  isActive?: boolean;
};

export type SourceInput = {
  siteName: string;
  url: string;
  sourceProductId?: string | null;
  variantId?: string | null;
  priceBdt?: number | null;
  origPriceBdt?: number | null;
  availability?: string | null;
  isActive?: boolean;
};

export type ImportIssue = { code: string; message: string };
export type ImportResult = {
  dryRun: boolean;
  products: { created: number; updated: number };
  variants: { created: number; updated: number };
  sources: { created: number; updated: number; priceChanged: number };
  images: { added: number };
  errors: ImportIssue[];
};

export type SuggestResult = {
  products: { id: string; code: string; nameEn: string; brand: string | null; isActive: boolean; category: { nameEn: string } | null; image: { sourceUrl: string; publicUrl: string | null } | null; priceMin: number | null }[];
  productTotal: number;
  brands: { id: string; name: string; _count: { products: number } }[];
  categories: { id: string; nameEn: string; _count: { productLinks: number } }[];
};

export type BulkAction = "block" | "unblock" | "archive" | "restore" | "setCategory" | "setBrand" | "reviewDone";
export type BulkResult = { requested: number; affected: number };

export type Analytics = {
  totals: { total: number; blocked: number; archived: number; inStock: number; outOfStock: number; multiSite: number };
  completeness: { total: number; withBrand: number; withCategory: number; withImage: number; withDescription: number; withPrice: number };
  byBrand: { id: string; name: string; products: number }[];
  byCategory: { id: string; name: string; products: number }[];
  bySite: { siteName: string; offers: number; inStock: number; outOfStock: number }[];
  priceBuckets: { label: string; count: number }[];
  price: { median: number | null; average: number | null; min: number | null; max: number | null; sampled: number };
  activity7d: { changes: number; priceRecords: number };
};

export type AuditItem = {
  id: string;
  productId: string | null;
  entity: string;
  entityId: string | null;
  action: string;
  changes: unknown;
  actorEmail: string | null;
  createdAt: string;
  product: { id: string; code: string; nameEn: string } | null;
};
export type AuditList = { total: number; page: number; pageSize: number; items: AuditItem[] };
