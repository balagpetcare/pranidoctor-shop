export type RefStatus = "PENDING" | "FOUND" | "PARTIAL" | "NOT_FOUND" | "ERROR";
export type OriginTag = "HUMAN_ORIGIN" | "VET_SOURCE";
/** Publishing state: live for doctors, being prepared, or parked for later review. */
export type ReviewStatus = "ACTIVE" | "DRAFT" | "POSTPONED";

export type MedicineListItem = {
  id: string;
  code: string;
  brandName: string;
  displayName: string;
  manufacturer: string | null;
  dosageForm: string | null;
  categoryCode: string | null;
  originTag: OriginTag | null;
  reviewStatus: ReviewStatus;
  postponedUntil: string | null;
  company: { id: string; name: string } | null;
  generic: { id: string; name: string; refStatus: RefStatus } | null;
  variantCount: number;
  strengths: string[];
  priceMin: number | null;
  priceMax: number | null;
};

export type MedicineList = { total: number; page: number; pageSize: number; items: MedicineListItem[] };

export type FacetValue = { value: string; count: number };
export type MedicineFacets = {
  total: number;
  origins: FacetValue[];
  categories: FacetValue[];
  dosageForms: FacetValue[];
  refStatuses: FacetValue[];
  reviewStatuses: FacetValue[];
};

export type ListFilters = {
  q: string;
  origin: string;
  category: string;
  dosageForm: string;
  refStatus: string;
  reviewStatus: string;
  page: number;
  pageSize: number;
};

export type RefSections = {
  indications?: string | null;
  dosage?: string | null;
  contraindications?: string | null;
  warnings?: string | null;
  boxedWarning?: string | null;
  pregnancy?: string | null;
  adverseReactions?: string | null;
  interactions?: string | null;
};
export type RefComponent = { name: string; status: "FOUND" | "NOT_FOUND"; url: string | null } & RefSections;

export type ClinicalValues = {
  withdrawalMilkDays: number | null;
  withdrawalMeatDays: number | null;
  prescriptionRequired: boolean | null;
  doctorNotes: string | null;
};

export type MedicineVariant = {
  id: string;
  code: string;
  name: string;
  strength: string | null;
  packSize: string | null;
  packUnit: string | null;
  sku: string | null;
  priceRefBdt: number | null;
  priceSellBdt: number | null;
  stockStatus: string | null;
  listing: { source?: string; url?: string; price_bdt?: number } | null;
};

export type MedicineDetail = ClinicalValues & {
  id: string;
  code: string;
  brandName: string;
  displayName: string;
  manufacturer: string | null;
  reviewStatus: ReviewStatus;
  postponedUntil: string | null;
  reviewNote: string | null;
  company: { id: string; name: string; country: string | null; isActive: boolean } | null;
  dosageForm: string | null;
  categoryCode: string | null;
  audience: string | null;
  originTag: OriginTag | null;
  speciesHint: string[];
  source: string | null;
  sourceRef: string | null;
  notes: string | null;
  siblingBrands: number;
  generic:
    | (ClinicalValues & {
        id: string;
        code: string;
        name: string;
        refStatus: RefStatus;
        refFetchedAt: string | null;
        refComponents: RefComponent[] | null;
      })
    | null;
  variants: MedicineVariant[];
};

export type GenericRow = {
  id: string;
  code: string;
  name: string;
  refStatus: RefStatus;
  withdrawalMilkDays: number | null;
  withdrawalMeatDays: number | null;
  prescriptionRequired: boolean | null;
  doctorNotes: string | null;
  brandCount: number;
  updatedAt?: string;
};

export type CompanyRow = {
  id: string;
  code: string;
  name: string;
  country: string | null;
  contact: string | null;
  notes: string | null;
  isActive: boolean;
  medicineCount: number;
  updatedAt?: string;
};

/** Body of the new / edited medicine form. Empty optional values are sent as null. */
export type MedicineDraft = {
  brandName: string;
  displayName: string | null;
  genericId: string | null;
  companyId: string | null;
  dosageForm: string | null;
  categoryCode: string | null;
  originTag: OriginTag | null;
  speciesHint: string[];
  notes: string | null;
};

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

export type GenericFilters = {
  q: string;
  refStatus: string;
  usage: "" | "used" | "unused";
  kind: "" | "single" | "combo";
  clinical: "" | "set" | "unset";
  origin: "" | "HUMAN_ORIGIN" | "VET_SOURCE";
  sort: "name" | "brands" | "updated";
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type GenericStats = {
  total: number;
  used: number;
  unused: number;
  combo: number;
  single: number;
  withClinical: number;
  vetUsed: number;
  refStatuses: Array<{ value: string; count: number }>;
};

export type LinkedMedicine = {
  id: string;
  brandName: string;
  displayName: string;
  dosageForm: string | null;
  productType: string | null;
  categoryCode: string | null;
  reviewStatus: string;
};

export type GenericDetail = Omit<GenericRow, "brandCount" | "updatedAt"> & {
  updatedAt: string;
  refSource: string | null;
  refFetchedAt: string | null;
  createdAt: string;
  medicineCount: number;
  medicines: Array<LinkedMedicine & { originTag: OriginTag | null; company: { id: string; name: string } | null }>;
};

export type CompanyFilters = {
  q: string;
  status: "" | "active" | "inactive";
  country: string;
  usage: "" | "with" | "without";
  sort: "name" | "medicines" | "country" | "updated";
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
};

export type CompanyStats = {
  total: number;
  active: number;
  inactive: number;
  withMedicines: number;
  withoutMedicines: number;
  countries: Array<{ value: string; count: number }>;
};

export type CompanyDetail = Omit<CompanyRow, "medicineCount" | "updatedAt"> & {
  updatedAt: string;
  createdAt: string;
  medicineCount: number;
  byType: Array<{ value: string; count: number }>;
  byCategory: Array<{ value: string; count: number }>;
  medicines: Array<LinkedMedicine & { generic: { id: string; name: string } | null }>;
};
