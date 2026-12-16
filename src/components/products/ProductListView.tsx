"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Badge, Button, Card, CardBody, Col, Dropdown, Form, Row, Table } from "react-bootstrap";

import Pagination from "@/components/Pagination";
import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { bulkProducts, getBrandOptions, getCategories, getProductStats, listProducts, type ProductQuery } from "@/lib/products/api";
import { errorText, useBi } from "@/lib/products/text";
import type { BrandOption, BulkAction, CategoriesMeta, ProductList, ProductStats } from "@/lib/products/types";

import { ProductSearchBox } from "./ProductSearchBox";
import { ProductThumb, imageSrc } from "./ProductThumb";

const EMPTY_FILTERS: ProductQuery = {
  q: "", status: "active", categoryId: "", brandId: "", audience: "",
  review: false, uncategorized: false, noBrand: false, noImage: false, noPrice: false, unverified: false,
  stock: "", site: "", sort: "name", page: 1, pageSize: 30,
};

type FlagKey = "review" | "uncategorized" | "noBrand" | "noImage" | "noPrice" | "unverified";
const FLAGS: { key: FlagKey; en: string; bn: string }[] = [
  { key: "review", en: "Needs duplicate review", bn: "ডুপ্লিকেট রিভিউ দরকার" },
  { key: "uncategorized", en: "No category", bn: "ক্যাটেগরি নেই" },
  { key: "noBrand", en: "No brand", bn: "ব্র্যান্ড নেই" },
  { key: "noImage", en: "No image", bn: "ছবি নেই" },
  { key: "noPrice", en: "No price", bn: "দাম নেই" },
  { key: "unverified", en: "Unverified clinical text", bn: "যাচাই হয়নি (ক্লিনিক্যাল)" },
];

/** Reads the filters that other pages put in the address (brand, category, quick flags). */
function filtersFromUrl(): ProductQuery {
  const sp = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const f: ProductQuery = { ...EMPTY_FILTERS, brandId: sp.get("brandId") ?? "", categoryId: sp.get("categoryId") ?? "", q: sp.get("q") ?? "" };
  for (const k of FLAGS) if (sp.get(k.key) === "1") f[k.key] = true;
  const st = sp.get("status");
  if (st === "blocked" || st === "archived" || st === "all") f.status = st;
  if (sp.get("stock") === "out") f.stock = "out";
  return f;
}

export function ProductListView() {
  const { money, n } = useI18n();
  const bi = useBi();
  const router = useRouter();

  const [filters, setFilters] = useState<ProductQuery>(filtersFromUrl);
  const [qInput, setQInput] = useState(filters.q);
  const [data, setData] = useState<ProductList | null>(null);
  const [stats, setStats] = useState<ProductStats | null>(null);
  const [cats, setCats] = useState<CategoriesMeta | null>(null);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const first = useRef(true);

  const refreshStats = useCallback(() => getProductStats().then(setStats).catch(() => setStats(null)), []);
  useEffect(() => {
    getCategories().then(setCats).catch(() => setCats(null));
    getBrandOptions().then(setBrands).catch(() => setBrands([]));
    refreshStats();
  }, [refreshStats]);

  // live search: the table follows the text box shortly after typing stops
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => setFilters((f) => (f.q === qInput.trim() ? f : { ...f, q: qInput.trim(), page: 1 })), 350);
    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => {
    let alive = true;
    listProducts(filters)
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e: unknown) => alive && setError(errorText(e)));
    return () => {
      alive = false;
    };
  }, [filters, tick]);

  // selection never outlives the page it was made on
  const [selectionFilters, setSelectionFilters] = useState(filters);
  if (filters !== selectionFilters) {
    setSelectionFilters(filters);
    setSelected(new Set());
  }

  const set = (patch: Partial<ProductQuery>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const reset = () => {
    setQInput("");
    setFilters({ ...EMPTY_FILTERS, pageSize: filters.pageSize });
  };
  const toggleFlag = (k: FlagKey) => set({ [k]: !filters[k] } as Partial<ProductQuery>);

  const catName = (id: string) => cats?.categories.find((c) => c.id === id)?.nameEn ?? "…";
  const brandName = (id: string) => brands.find((b) => b.id === id)?.name ?? "…";
  const chips: { label: string; clear: () => void }[] = [];
  if (filters.categoryId) chips.push({ label: `${bi("Category", "ক্যাটেগরি")}: ${catName(filters.categoryId)}`, clear: () => set({ categoryId: "" }) });
  if (filters.brandId) chips.push({ label: `${bi("Brand", "ব্র্যান্ড")}: ${brandName(filters.brandId)}`, clear: () => set({ brandId: "" }) });
  if (filters.site) chips.push({ label: `${bi("Site", "সাইট")}: ${filters.site}`, clear: () => set({ site: "" }) });
  if (filters.stock) chips.push({ label: filters.stock === "in" ? bi("In stock", "স্টকে আছে") : bi("Out of stock", "স্টক শেষ"), clear: () => set({ stock: "" }) });
  if (filters.audience) chips.push({ label: `${bi("Audience", "শ্রোতা")}: ${filters.audience}`, clear: () => set({ audience: "" }) });
  if (filters.status !== "active") chips.push({ label: { blocked: bi("Blocked", "ব্লকড"), archived: bi("Archived", "আর্কাইভ"), all: bi("All statuses", "সব অবস্থা"), active: "" }[filters.status], clear: () => set({ status: "active" }) });
  for (const f of FLAGS) if (filters[f.key]) chips.push({ label: bi(f.en, f.bn), clear: () => toggleFlag(f.key) });
  const filterCount = chips.length;

  const tiles: { id: string; icon: string; tone: string; en: string; bn: string; value: number | undefined; on: boolean; go: () => void }[] = [
    { id: "all", icon: "solar:box-bold-duotone", tone: "primary", en: "On sale", bn: "বিক্রির জন্য", value: stats?.total, on: false, go: reset },
    { id: "blocked", icon: "solar:danger-triangle-bold-duotone", tone: "danger", en: "Blocked", bn: "ব্লকড", value: stats?.blocked, on: filters.status === "blocked", go: () => set({ status: filters.status === "blocked" ? "active" : "blocked" }) },
    { id: "out", icon: "solar:bag-4-bold-duotone", tone: "secondary", en: "Out of stock", bn: "স্টক শেষ", value: stats?.outOfStock, on: filters.stock === "out", go: () => set({ stock: filters.stock === "out" ? "" : "out" }) },
    { id: "review", icon: "solar:eye-broken", tone: "warning", en: "Needs review", bn: "রিভিউ দরকার", value: stats?.review, on: filters.review, go: () => toggleFlag("review") },
    { id: "uncat", icon: "solar:clipboard-list-bold-duotone", tone: "info", en: "No category", bn: "ক্যাটেগরি নেই", value: stats?.uncategorized, on: filters.uncategorized, go: () => toggleFlag("uncategorized") },
    { id: "nobrand", icon: "solar:tag-bold-duotone", tone: "info", en: "No brand", bn: "ব্র্যান্ড নেই", value: stats?.noBrand, on: filters.noBrand, go: () => toggleFlag("noBrand") },
  ];

  // bulk actions
  const ids = [...selected];
  const pageIds = data?.items.map((p) => p.id) ?? [];
  const allOnPage = pageIds.length > 0 && pageIds.every((i) => selected.has(i));
  const runBulk = async (action: BulkAction, extra: { categoryId?: string | null; brandId?: string | null } = {}, confirmText?: string) => {
    if (!ids.length) return;
    if (confirmText && !window.confirm(confirmText)) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const r = await bulkProducts({ ids, action, ...extra });
      setNotice(bi(`Done: ${r.affected} products updated.`, `হয়েছে: ${r.affected}টি প্রোডাক্ট বদলেছে।`));
      setSelected(new Set());
      setTick((t) => t + 1);
      refreshStats();
    } catch (e: unknown) {
      setError(errorText(e));
    } finally {
      setBulkBusy(false);
    }
  };

  const colCount = 9;
  const summary = useMemo(() => (data ? bi(`${n(data.total)} products`, `${n(data.total)}টি প্রোডাক্ট`) : ""), [data, bi, n]);

  return (
    <>
      <PageTitle titleKey="nav.products" />
      <Row className="mb-3 align-items-center">
        <Col>
          <h4 className="mb-0">{bi("All products", "সব প্রোডাক্ট")}</h4>
          <p className="text-muted mb-0 fs-13">{bi("Search, filter, block and manage every product from here.", "এখান থেকে সব প্রোডাক্ট খুঁজুন, ফিল্টার করুন, ব্লক করুন ও পরিচালনা করুন।")}</p>
        </Col>
        <Col xs="auto" className="d-flex gap-2">
          <Link href="/admin/products/analytics" className="btn btn-outline-secondary">
            <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-1" />
            {bi("Overview", "ওভারভিউ")}
          </Link>
          <Link href="/admin/products/import" className="btn btn-outline-secondary">
            <IconifyIcon icon="solar:import-bold-duotone" className="me-1" />
            {bi("Import", "ইমপোর্ট")}
          </Link>
          <Link href="/admin/products/new" className="btn btn-primary">
            <IconifyIcon icon="solar:add-circle-bold-duotone" className="me-1" />
            {bi("New product", "নতুন প্রোডাক্ট")}
          </Link>
        </Col>
      </Row>

      <Row className="g-2 mb-3">
        {tiles.map((t) => (
          <Col key={t.id} xs={6} md={4} xl={2}>
            <button type="button" onClick={t.go} className={`card w-100 text-start border mb-0 ${t.on ? "border-primary" : ""}`} style={{ cursor: "pointer" }} aria-pressed={t.on}>
              <div className="card-body py-2 px-3 d-flex align-items-center gap-2">
                <span className={`avatar-sm rounded bg-${t.tone}-subtle text-${t.tone} d-flex align-items-center justify-content-center flex-shrink-0`}>
                  <IconifyIcon icon={t.icon} className="fs-20" />
                </span>
                <span className="min-w-0">
                  <span className="d-block fs-18 fw-semibold lh-sm">{t.value === undefined ? "—" : n(t.value)}</span>
                  <span className="d-block text-muted fs-12 text-truncate">{bi(t.en, t.bn)}</span>
                </span>
              </div>
            </button>
          </Col>
        ))}
      </Row>

      <Card>
        <div className="card-header">
          <Row className="g-2 align-items-center">
            <Col lg>
              <ProductSearchBox
                value={qInput}
                onChange={setQInput}
                onSubmit={(v) => {
                  setQInput(v);
                  setFilters((f) => ({ ...f, q: v, page: 1 }));
                }}
                onPickProduct={(id) => router.push(`/admin/products/${id}`)}
                onPickBrand={(id) => {
                  setQInput("");
                  setFilters((f) => ({ ...f, q: "", brandId: id, page: 1 }));
                }}
                onPickCategory={(id) => {
                  setQInput("");
                  setFilters((f) => ({ ...f, q: "", categoryId: id, page: 1 }));
                }}
              />
            </Col>
            <Col lg="auto" className="d-flex gap-2">
              <Dropdown autoClose="outside" align="end">
                <Dropdown.Toggle variant="outline-secondary" id="product-filters">
                  <IconifyIcon icon="solar:settings-bold-duotone" className="me-1" />
                  {bi("Filters", "ফিল্টার")}
                  {filterCount > 0 && <Badge bg="primary" className="ms-2">{filterCount}</Badge>}
                </Dropdown.Toggle>
                <Dropdown.Menu className="p-3 shadow" style={{ width: 460, maxWidth: "92vw" }}>
                  <Row className="g-2">
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Category", "ক্যাটেগরি")}</Form.Label>
                      <Form.Select size="sm" value={filters.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                        <option value="">{bi("All", "সব")}</option>
                        {cats?.categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Brand", "ব্র্যান্ড")}</Form.Label>
                      <Form.Select size="sm" value={filters.brandId} onChange={(e) => set({ brandId: e.target.value })}>
                        <option value="">{bi("All", "সব")}</option>
                        {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Source site", "সোর্স সাইট")}</Form.Label>
                      <Form.Select size="sm" value={filters.site} onChange={(e) => set({ site: e.target.value })}>
                        <option value="">{bi("All", "সব")}</option>
                        {stats?.sites.map((s) => <option key={s.siteName} value={s.siteName}>{s.siteName} ({n(s.offers)})</option>)}
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Stock", "স্টক")}</Form.Label>
                      <Form.Select size="sm" value={filters.stock} onChange={(e) => set({ stock: e.target.value as ProductQuery["stock"] })}>
                        <option value="">{bi("All", "সব")}</option>
                        <option value="in">{bi("In stock", "স্টকে আছে")}</option>
                        <option value="out">{bi("Out of stock", "স্টক শেষ")}</option>
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Status", "অবস্থা")}</Form.Label>
                      <Form.Select size="sm" value={filters.status} onChange={(e) => set({ status: e.target.value as ProductQuery["status"] })}>
                        <option value="active">{bi("On sale", "বিক্রির জন্য")}</option>
                        <option value="blocked">{bi("Blocked", "ব্লকড")}</option>
                        <option value="archived">{bi("Archived", "আর্কাইভ")}</option>
                        <option value="all">{bi("All", "সব")}</option>
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Label className="fs-13 text-muted mb-1">{bi("Audience", "শ্রোতা")}</Form.Label>
                      <Form.Select size="sm" value={filters.audience} onChange={(e) => set({ audience: e.target.value as ProductQuery["audience"] })}>
                        <option value="">{bi("All", "সব")}</option>
                        <option value="PET">{bi("Pet", "পোষা প্রাণী")}</option>
                        <option value="VET">{bi("Vet", "ভেটেরিনারি")}</option>
                        <option value="FARM">{bi("Farm", "খামার")}</option>
                      </Form.Select>
                    </Col>
                    <Col xs={12}>
                      <div className="fs-13 text-muted mb-1">{bi("Needs attention", "মনোযোগ দরকার")}</div>
                      <div className="d-flex flex-wrap gap-x-3 gap-y-1">
                        {FLAGS.map((f) => (
                          <Form.Check key={f.key} type="checkbox" id={`flag-${f.key}`} className="me-3" label={bi(f.en, f.bn)} checked={filters[f.key]} onChange={() => toggleFlag(f.key)} />
                        ))}
                      </div>
                    </Col>
                  </Row>
                  <div className="d-flex justify-content-between mt-3">
                    <Button size="sm" variant="light" onClick={reset}>{bi("Reset all", "সব মুছুন")}</Button>
                    <span className="text-muted fs-13 align-self-center">{summary}</span>
                  </div>
                </Dropdown.Menu>
              </Dropdown>
              <Form.Select style={{ width: 170 }} value={filters.sort} onChange={(e) => set({ sort: e.target.value as ProductQuery["sort"] })} aria-label={bi("Sort", "সাজান")}>
                <option value="name">{bi("Name A–Z", "নাম A–Z")}</option>
                <option value="newest">{bi("Newest first", "নতুন আগে")}</option>
                <option value="updated">{bi("Recently changed", "সাম্প্রতিক পরিবর্তন")}</option>
              </Form.Select>
            </Col>
          </Row>
          {(chips.length > 0 || filters.q) && (
            <div className="d-flex flex-wrap gap-2 align-items-center mt-2">
              {filters.q && (
                <span className="badge bg-primary-subtle text-primary fw-normal fs-13 d-inline-flex align-items-center gap-1">
                  “{filters.q}”
                  <button type="button" className="btn btn-link p-0 border-0 lh-1 text-reset" aria-label={bi("Remove", "সরান")} onClick={() => { setQInput(""); set({ q: "" }); }}>×</button>
                </span>
              )}
              {chips.map((c) => (
                <span key={c.label} className="badge bg-light text-dark border fw-normal fs-13 d-inline-flex align-items-center gap-1">
                  {c.label}
                  <button type="button" className="btn btn-link p-0 border-0 lh-1 text-reset" aria-label={bi("Remove filter", "ফিল্টার সরান")} onClick={c.clear}>×</button>
                </span>
              ))}
              <Button size="sm" variant="link" className="p-0" onClick={reset}>{bi("Clear all", "সব মুছুন")}</Button>
              <span className="ms-auto text-muted fs-13">{summary}</span>
            </div>
          )}
        </div>

        {selected.size > 0 && (
          <div className="px-3 py-2 bg-primary-subtle d-flex flex-wrap gap-2 align-items-center border-bottom">
            <strong className="fs-14">{bi(`${selected.size} selected`, `${selected.size}টি বাছা হয়েছে`)}</strong>
            <Button size="sm" variant="outline-danger" disabled={bulkBusy} onClick={() => runBulk("block", {}, bi(`Block ${selected.size} products? They will be hidden from the store.`, `${selected.size}টি প্রোডাক্ট ব্লক করবেন? স্টোরে এগুলো দেখাবে না।`))}>{bi("Block", "ব্লক")}</Button>
            <Button size="sm" variant="outline-success" disabled={bulkBusy} onClick={() => runBulk("unblock")}>{bi("Unblock", "আনব্লক")}</Button>
            <Button size="sm" variant="outline-secondary" disabled={bulkBusy} onClick={() => runBulk("archive", {}, bi(`Archive ${selected.size} products?`, `${selected.size}টি প্রোডাক্ট আর্কাইভ করবেন?`))}>{bi("Archive", "আর্কাইভ")}</Button>
            <Button size="sm" variant="outline-secondary" disabled={bulkBusy} onClick={() => runBulk("restore")}>{bi("Restore", "ফেরত আনুন")}</Button>
            <Dropdown>
              <Dropdown.Toggle size="sm" variant="outline-secondary" disabled={bulkBusy}>{bi("Set category", "ক্যাটেগরি দিন")}</Dropdown.Toggle>
              <Dropdown.Menu style={{ maxHeight: 320, overflowY: "auto" }}>
                <Dropdown.Item onClick={() => runBulk("setCategory", { categoryId: null }, bi("Remove the category from the selected products?", "বাছা প্রোডাক্টের ক্যাটেগরি মুছবেন?"))}>{bi("— No category —", "— ক্যাটেগরি নেই —")}</Dropdown.Item>
                {cats?.categories.filter((c) => c.isActive).map((c) => (
                  <Dropdown.Item key={c.id} onClick={() => runBulk("setCategory", { categoryId: c.id })}>{c.nameEn}</Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>
            <Dropdown>
              <Dropdown.Toggle size="sm" variant="outline-secondary" disabled={bulkBusy}>{bi("Set brand", "ব্র্যান্ড দিন")}</Dropdown.Toggle>
              <Dropdown.Menu style={{ maxHeight: 320, overflowY: "auto" }}>
                <Dropdown.Item onClick={() => runBulk("setBrand", { brandId: null }, bi("Remove the brand from the selected products?", "বাছা প্রোডাক্টের ব্র্যান্ড মুছবেন?"))}>{bi("— No brand —", "— ব্র্যান্ড নেই —")}</Dropdown.Item>
                {brands.map((b) => (
                  <Dropdown.Item key={b.id} onClick={() => runBulk("setBrand", { brandId: b.id })}>{b.name}</Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>
            <Button size="sm" variant="outline-warning" disabled={bulkBusy} onClick={() => runBulk("reviewDone")}>{bi("Review done", "রিভিউ শেষ")}</Button>
            <Button size="sm" variant="link" className="ms-auto" onClick={() => setSelected(new Set())}>{bi("Clear selection", "বাছাই মুছুন")}</Button>
          </div>
        )}

        <CardBody className="p-0">
          {notice && <Alert variant="success" className="m-3" dismissible onClose={() => setNotice(null)}>{notice}</Alert>}
          {error && <Alert variant="danger" className="m-3" dismissible onClose={() => setError(null)}>{error}</Alert>}
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 40 }}>
                    <Form.Check
                      type="checkbox"
                      aria-label={bi("Select all on this page", "এই পাতার সব বাছুন")}
                      checked={allOnPage}
                      onChange={() => setSelected(allOnPage ? new Set() : new Set(pageIds))}
                    />
                  </th>
                  <th style={{ width: 72 }}>{bi("Image", "ছবি")}</th>
                  <th>{bi("Product", "প্রোডাক্ট")}</th>
                  <th>{bi("Brand", "ব্র্যান্ড")}</th>
                  <th>{bi("Category", "ক্যাটেগরি")}</th>
                  <th className="text-center">{bi("Variants", "ভেরিয়েন্ট")}</th>
                  <th>{bi("Sources", "সোর্স")}</th>
                  <th className="text-end">{bi("Price (BDT)", "দাম (টাকা)")}</th>
                  <th>{bi("Status", "অবস্থা")}</th>
                </tr>
              </thead>
              <tbody>
                {!data && !error && <tr><td colSpan={colCount} className="text-center text-muted py-4">{bi("Loading…", "লোড হচ্ছে…")}</td></tr>}
                {data && data.items.length === 0 && <tr><td colSpan={colCount} className="text-center text-muted py-4">{bi("No products match these filters.", "এই ফিল্টারে কোনো প্রোডাক্ট নেই।")}</td></tr>}
                {data?.items.map((p) => {
                  const lo = p.sourceMin ?? p.sellMin;
                  const hi = p.sourceMax ?? p.sellMax ?? lo;
                  const extraCats = Math.max(0, p._count.categoryLinks - 1);
                  return (
                    <tr key={p.id} role="button" onClick={() => router.push(`/admin/products/${p.id}`)} style={{ cursor: "pointer" }} className={selected.has(p.id) ? "table-active" : ""}>
                      <td onClick={(e) => e.stopPropagation()}>
                        <Form.Check
                          type="checkbox"
                          aria-label={bi("Select product", "প্রোডাক্ট বাছুন")}
                          checked={selected.has(p.id)}
                          onChange={() => setSelected((s) => { const x = new Set(s); if (x.has(p.id)) x.delete(p.id); else x.add(p.id); return x; })}
                        />
                      </td>
                      <td><ProductThumb src={imageSrc(p.images[0])} size={56} /></td>
                      <td style={{ maxWidth: 420 }}>
                        <p className="mb-0 fw-semibold">{p.nameEn}</p>
                        {p.nameBn && <p className="mb-0 text-muted fs-13">{p.nameBn}</p>}
                        <p className="mb-0 text-muted fs-12">
                          {p.code}
                          {p.needsReview && <Badge bg="warning" text="dark" className="ms-2">{bi("Review", "রিভিউ")}</Badge>}
                        </p>
                      </td>
                      <td>{p.brand ?? <span className="text-muted">—</span>}</td>
                      <td>
                        {p.category ? p.category.nameEn : <span className="text-muted">—</span>}
                        {extraCats > 0 && <Badge bg="light" text="dark" className="ms-1">+{extraCats}</Badge>}
                      </td>
                      <td className="text-center">{n(p._count.variants)}</td>
                      <td>
                        <span className="fs-13">{p.sites.slice(0, 2).join(", ") || "—"}</span>
                        {p.sites.length > 2 && <Badge bg="light" text="dark" className="ms-1">+{p.sites.length - 2}</Badge>}
                      </td>
                      <td className="text-end">
                        <div>{lo === null ? "—" : lo === hi ? money(lo) : `${money(lo)} – ${money(hi ?? lo)}`}</div>
                        {p._count.sources > 0 && <span className={`fs-12 ${p.inStock ? "text-success" : "text-danger"}`}>{p.inStock ? bi("In stock", "স্টকে আছে") : bi("Out of stock", "স্টক শেষ")}</span>}
                      </td>
                      <td>
                        {p.archivedAt ? <Badge bg="secondary">{bi("Archived", "আর্কাইভ")}</Badge> : !p.isActive ? <Badge bg="danger">{bi("Blocked", "ব্লকড")}</Badge> : <Badge bg="success">{bi("Active", "সক্রিয়")}</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </CardBody>
        {data && data.total > 0 && (
          <div className="card-footer">
            <Pagination
              page={data.page}
              total={data.total}
              pageSize={data.pageSize}
              onPage={(p) => setFilters((f) => ({ ...f, page: p }))}
              onPageSize={(s) => setFilters((f) => ({ ...f, pageSize: s, page: 1 }))}
            />
          </div>
        )}
      </Card>
    </>
  );
}
