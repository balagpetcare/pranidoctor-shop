import type {
  ClinicalValues,
  CompanyDetail,
  CompanyFilters,
  CompanyRow,
  CompanyStats,
  GenericDetail,
  GenericFilters,
  GenericRow,
  GenericStats,
  Paged,
  ListFilters,
  MedicineDetail,
  MedicineDraft,
  MedicineFacets,
  MedicineList,
  ReviewStatus,
} from "./types";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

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

const send = <T,>(path: string, method: "POST" | "PATCH", body: unknown) =>
  call<T>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function fetchMedicines(f: ListFilters): Promise<MedicineList> {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.origin) sp.set("origin", f.origin);
  if (f.category) sp.set("category", f.category);
  if (f.dosageForm) sp.set("dosageForm", f.dosageForm);
  if (f.refStatus) sp.set("refStatus", f.refStatus);
  if (f.reviewStatus) sp.set("reviewStatus", f.reviewStatus);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<MedicineList>(`catalog-medicines?${sp.toString()}`);
}

export const fetchFacets = () => call<MedicineFacets>("catalog-medicine-facets");
export const fetchMedicine = (id: string) => call<MedicineDetail>(`catalog-medicines/${encodeURIComponent(id)}`);

export const saveMedicineClinical = (id: string, body: Partial<ClinicalValues>) =>
  send<ClinicalValues>(`catalog-medicines/${encodeURIComponent(id)}`, "PATCH", body);
export const saveGenericClinical = (id: string, body: Partial<ClinicalValues>) =>
  send<ClinicalValues>(`catalog-medicine-generics/${encodeURIComponent(id)}`, "PATCH", body);

/** Creates a medicine; the response is the saved medicine detail. */
export const createMedicine = (body: MedicineDraft & { reviewStatus: ReviewStatus; postponedUntil?: string | null; reviewNote?: string | null }) =>
  send<MedicineDetail>("catalog-medicines", "POST", body);

export const updateMedicineDetails = (id: string, body: Partial<MedicineDraft>) =>
  send<MedicineDetail>(`catalog-medicines/${encodeURIComponent(id)}/details`, "PATCH", body);

export const setMedicineStatus = (id: string, body: { reviewStatus: ReviewStatus; postponedUntil?: string | null; reviewNote?: string | null }) =>
  send<MedicineDetail>(`catalog-medicines/${encodeURIComponent(id)}/status`, "PATCH", body);

export const fetchGenerics = (q: string, limit = 50) => {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  sp.set("limit", String(limit));
  return call<{ items: GenericRow[] }>(`catalog-medicine-generics?${sp.toString()}`);
};
export const createGeneric = (body: {
  name: string;
  withdrawalMilkDays?: number | null;
  withdrawalMeatDays?: number | null;
  prescriptionRequired?: boolean | null;
  doctorNotes?: string | null;
}) => send<{ id: string; code: string; name: string; refStatus: string }>("catalog-medicine-generics", "POST", body);

export const fetchCompanies = (q: string, status: "active" | "inactive" | "", limit = 100) => {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (status) sp.set("status", status);
  sp.set("limit", String(limit));
  return call<{ items: CompanyRow[] }>(`catalog-medicine-companies?${sp.toString()}`);
};
export const createCompany = (body: { name: string; country?: string | null; contact?: string | null; notes?: string | null; isActive?: boolean }) =>
  send<Pick<CompanyRow, "id" | "code" | "name" | "isActive">>("catalog-medicine-companies", "POST", body);
export const updateCompany = (id: string, body: Partial<{ name: string; country: string | null; contact: string | null; notes: string | null; isActive: boolean }>) =>
  send<CompanyRow>(`catalog-medicine-companies/${encodeURIComponent(id)}`, "PATCH", body);

// ---- enterprise lists (server-side paging, sorting and filters)
export function fetchGenericPage(f: GenericFilters): Promise<Paged<GenericRow>> {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.refStatus) sp.set("refStatus", f.refStatus);
  if (f.usage) sp.set("usage", f.usage);
  if (f.kind) sp.set("kind", f.kind);
  if (f.clinical) sp.set("clinical", f.clinical);
  if (f.origin) sp.set("origin", f.origin);
  sp.set("sort", f.sort);
  sp.set("dir", f.dir);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<Paged<GenericRow>>(`catalog-medicine-generics?${sp.toString()}`);
}
export const fetchGenericStats = () => call<GenericStats>("catalog-medicine-generic-stats");
export const fetchGenericDetail = (id: string) => call<GenericDetail>(`catalog-medicine-generics/${encodeURIComponent(id)}`);

export function fetchCompanyPage(f: CompanyFilters): Promise<Paged<CompanyRow>> {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.status) sp.set("status", f.status);
  if (f.country) sp.set("country", f.country);
  if (f.usage) sp.set("usage", f.usage);
  sp.set("sort", f.sort);
  sp.set("dir", f.dir);
  sp.set("page", String(f.page));
  sp.set("pageSize", String(f.pageSize));
  return call<Paged<CompanyRow>>(`catalog-medicine-companies?${sp.toString()}`);
}
export const fetchCompanyStats = () => call<CompanyStats>("catalog-medicine-company-stats");
export const fetchCompanyDetail = (id: string) => call<CompanyDetail>(`catalog-medicine-companies/${encodeURIComponent(id)}`);
export const bulkCompanies = (body: { ids: string[]; action: "activate" | "deactivate" }) =>
  send<{ updated: number }>("catalog-medicine-company-bulk", "POST", body);

export const updateGeneric = (
  id: string,
  body: Partial<{ name: string; withdrawalMilkDays: number | null; withdrawalMeatDays: number | null; prescriptionRequired: boolean | null; doctorNotes: string | null }>,
) => send<{ id: string; code: string; name: string }>(`catalog-medicine-generics/${encodeURIComponent(id)}`, "PATCH", body);
