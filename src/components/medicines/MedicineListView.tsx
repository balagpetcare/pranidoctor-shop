"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row } from "react-bootstrap";

import DosageFormBadge from "@/components/medicines/DosageFormBadge";
import StatCard from "@/components/medicines/StatCard";
import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { ApiError, fetchFacets, fetchMedicines } from "@/lib/medicines/api";
import { categoryKey, originKey, REF_STATUS_BADGE, refStatusKey } from "@/lib/medicines/labels";
import { REVIEW_BADGE, REVIEW_STATUSES, reviewKey } from "@/lib/medicines/review";
import type { ListFilters, MedicineFacets, MedicineList } from "@/lib/medicines/types";

const DEFAULT_PAGE_SIZE = 30;

function readFilters(sp: URLSearchParams): ListFilters {
  const page = Number.parseInt(sp.get("page") ?? "1", 10);
  const size = Number.parseInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10);
  return {
    q: sp.get("q") ?? "",
    origin: sp.get("origin") ?? "",
    category: sp.get("category") ?? "",
    dosageForm: sp.get("dosageForm") ?? "",
    refStatus: sp.get("refStatus") ?? "",
    reviewStatus: sp.get("reviewStatus") ?? "",
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize: [30, 50, 100].includes(size) ? size : DEFAULT_PAGE_SIZE,
  };
}

export function MedicineListView() {
  const { t, n, money } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams.toString())), [searchParams]);

  const [qInput, setQInput] = useState(filters.q);
  const [seenQ, setSeenQ] = useState(filters.q);
  if (seenQ !== filters.q) {
    // URL changed (back/forward, reset, top-bar search): bring the search box in step
    setSeenQ(filters.q);
    setQInput(filters.q);
  }
  const [facets, setFacets] = useState<MedicineFacets | null>(null);
  const [data, setData] = useState<MedicineList | null>(null);
  const [outcome, setOutcome] = useState<{ key: string; error: unknown } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reqKey = `${JSON.stringify(filters)}#${reloadKey}`;
  const loading = outcome?.key !== reqKey;
  const failed = outcome && outcome.key === reqKey && outcome.error !== null;
  const error = failed ? describeError(outcome.error, t, "med.loadFailed") : null;

  const push = useCallback(
    (patch: Partial<ListFilters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams();
      if (next.q) sp.set("q", next.q);
      if (next.origin) sp.set("origin", next.origin);
      if (next.category) sp.set("category", next.category);
      if (next.dosageForm) sp.set("dosageForm", next.dosageForm);
      if (next.refStatus) sp.set("refStatus", next.refStatus);
      if (next.reviewStatus) sp.set("reviewStatus", next.reviewStatus);
      if (next.page > 1) sp.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) sp.set("pageSize", String(next.pageSize));
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  useEffect(() => {
    if (qInput === filters.q) return;
    const timer = setTimeout(() => push({ q: qInput.trim(), page: 1 }), 350);
    return () => clearTimeout(timer);
  }, [qInput, filters.q, push]);

  useEffect(() => {
    let alive = true;
    fetchFacets()
      .then((f) => alive && setFacets(f))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetchMedicines(filters)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setOutcome({ key: reqKey, error: null });
      })
      .catch((e: unknown) => {
        if (alive) setOutcome({ key: reqKey, error: e instanceof ApiError ? e : new Error("load") });
      });
    return () => {
      alive = false;
    };
  }, [filters, reqKey]);

  const count = (rows: MedicineFacets["origins"] | undefined, v: string) => rows?.find((r) => r.value === v)?.count ?? 0;
  const refFound = count(facets?.refStatuses, "FOUND") + count(facets?.refStatuses, "PARTIAL");
  const refTotal = (facets?.refStatuses ?? []).reduce((a, r) => a + r.count, 0);
  const reviewTotal = (facets?.reviewStatuses ?? []).reduce((a, r) => a + r.count, 0);
  const hasFilter = Boolean(filters.q || filters.origin || filters.category || filters.dosageForm || filters.refStatus || filters.reviewStatus);
  const priceText = (min: number | null, max: number | null) =>
    min === null || max === null ? t("common.none") : min === max ? money(min) : `${money(min)}–${money(max)}`;
  const catLabel = (code: string | null) => {
    if (!code) return t("common.none");
    const k = categoryKey(code);
    return k ? t(k) : code;
  };

  return (
    <>
      <PageTitle titleKey="med.title" />

      <Row>
        <StatCard icon="solar:medical-kit-bold-duotone" name={t("med.stat.total")} value={facets ? n(facets.total) : "…"} />
        <StatCard icon="solar:test-tube-bold-duotone" name={t("med.stat.human")} value={facets ? n(count(facets.origins, "HUMAN_ORIGIN")) : "…"} note={t("med.stat.humanNote")} variant="info" />
        <StatCard icon="solar:health-bold-duotone" name={t("med.stat.vet")} value={facets ? n(count(facets.origins, "VET_SOURCE")) : "…"} variant="success" />
        <StatCard
          icon="solar:document-medicine-bold-duotone"
          name={t("med.stat.ref")}
          value={facets ? n(refFound) : "…"}
          note={facets ? t("med.stat.refNote", { total: n(refTotal) }) : undefined}
          variant="warning"
        />
      </Row>

      <Row>
        <Col xl={12}>
          <Card>
            <CardHeader className="d-flex justify-content-between align-items-center gap-1">
              <CardTitle as="h4" className="flex-grow-1">{t("med.allMedicines")}</CardTitle>
              <Link href="/admin/medicines/new" className="btn btn-primary btn-sm">
                <IconifyIcon icon="solar:add-circle-linear" className="align-middle fs-16 me-1" />
                {t("med.add")}
              </Link>
              {hasFilter ? (
                <Button size="sm" variant="outline-light" onClick={() => router.replace(pathname, { scroll: false })}>
                  <IconifyIcon icon="solar:close-circle-linear" className="align-middle fs-16 me-1" />
                  {t("common.clear")}
                </Button>
              ) : null}
            </CardHeader>
            <CardBody className="border-bottom pb-2">
              <div className="d-flex flex-wrap gap-2 mb-3" role="tablist" aria-label={t("med.filter.status")}>
                {[{ value: "", label: t("med.tab.all"), count: reviewTotal }, ...REVIEW_STATUSES.map((s) => ({ value: s, label: t(reviewKey(s)), count: count(facets?.reviewStatuses, s) }))].map((tab) => {
                  const active = filters.reviewStatus === tab.value;
                  return (
                    <button key={tab.value || "all"} type="button" role="tab" aria-selected={active} className={`btn btn-sm ${active ? "btn-primary" : "btn-light"}`} onClick={() => push({ reviewStatus: tab.value, page: 1 })}>
                      {tab.label} <span className="ms-1 opacity-75">{n(tab.count)}</span>
                    </button>
                  );
                })}
              </div>
              <Row className="g-2">
                <Col lg={4}>
                  <div className="position-relative">
                    <input
                      type="search"
                      className="form-control" style={{ paddingLeft: 48 }}
                      value={qInput}
                      onChange={(e) => setQInput(e.target.value)}
                      placeholder={t("med.search")}
                      aria-label={t("med.search")}
                    />
                    <IconifyIcon icon="solar:magnifer-linear" className="position-absolute top-50 translate-middle-y ms-3 start-0 fs-18 text-muted" />
                  </div>
                </Col>
                <Col sm={6} lg>
                  <select aria-label={t("med.filter.origin")} className="form-select" value={filters.origin} onChange={(e) => push({ origin: e.target.value, page: 1 })}>
                    <option value="">{t("med.filter.allOrigins")}</option>
                    {(facets?.origins ?? []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.value === "HUMAN_ORIGIN" || o.value === "VET_SOURCE" ? t(originKey(o.value)) : o.value} ({n(o.count)})
                      </option>
                    ))}
                  </select>
                </Col>
                <Col sm={6} lg>
                  <select aria-label={t("med.filter.category")} className="form-select" value={filters.category} onChange={(e) => push({ category: e.target.value, page: 1 })}>
                    <option value="">{t("med.filter.allCategories")}</option>
                    {(facets?.categories ?? []).map((o) => (
                      <option key={o.value} value={o.value}>{catLabel(o.value)} ({n(o.count)})</option>
                    ))}
                  </select>
                </Col>
                <Col sm={6} lg>
                  <select aria-label={t("med.filter.form")} className="form-select" value={filters.dosageForm} onChange={(e) => push({ dosageForm: e.target.value, page: 1 })}>
                    <option value="">{t("med.filter.allForms")}</option>
                    {(facets?.dosageForms ?? []).map((o) => (
                      <option key={o.value} value={o.value}>{o.value} ({n(o.count)})</option>
                    ))}
                  </select>
                </Col>
                <Col sm={6} lg>
                  <select aria-label={t("med.filter.ref")} className="form-select" value={filters.refStatus} onChange={(e) => push({ refStatus: e.target.value, page: 1 })}>
                    <option value="">{t("med.filter.allRef")}</option>
                    {(facets?.refStatuses ?? []).map((o) => (
                      <option key={o.value} value={o.value}>{t(refStatusKey(o.value as keyof typeof REF_STATUS_BADGE))}</option>
                    ))}
                  </select>
                </Col>
              </Row>
            </CardBody>

            {error ? (
              <CardBody className="text-center py-5">
                <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="fs-48 text-danger" />
                <p className="mt-2 mb-3" role="alert">{error}</p>
                <Button variant="primary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                  <IconifyIcon icon="solar:refresh-linear" className="align-middle fs-16 me-1" />
                  {t("common.retry")}
                </Button>
              </CardBody>
            ) : loading && !data ? (
              <CardBody className="text-center py-5 text-muted">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
                {t("med.loading")}
              </CardBody>
            ) : data && data.total === 0 ? (
              <CardBody className="text-center py-5">
                <IconifyIcon icon="solar:medical-kit-bold-duotone" className="fs-48 text-muted" />
                <h5 className="mt-2">{t("med.empty.title")}</h5>
                <p className="text-muted mb-0">{t("med.empty.text")}</p>
              </CardBody>
            ) : data ? (
              <>
                <div className="table-responsive">
                  <table className={`table align-middle mb-0 table-hover table-centered ${loading ? "opacity-50" : ""}`}>
                    <thead className="bg-light-subtle">
                      <tr>
                        <th>{t("med.col.brand")}</th>
                        <th>{t("med.col.generic")}</th>
                        <th>{t("med.col.company")}</th>
                        <th>{t("med.col.form")}</th>
                        <th>{t("med.col.category")}</th>
                        <th>{t("med.col.price")}</th>
                        <th>{t("med.col.origin")}</th>
                        <th>{t("med.col.action")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((m) => (
                        <tr key={m.id}>
                          <td className="table-wrap-cell">
                            <Link href={`/admin/medicines/${m.id}`} className="text-dark fw-medium fs-15">{m.displayName || m.brandName}</Link>
                            {m.reviewStatus !== "ACTIVE" ? (
                              <span className={`badge badge-soft-${REVIEW_BADGE[m.reviewStatus]} text-${REVIEW_BADGE[m.reviewStatus]} ms-2`}>{t(reviewKey(m.reviewStatus))}</span>
                            ) : null}
                            <p className="text-muted mb-0 mt-1 fs-13">
                              {m.strengths.length
                                ? `${m.strengths.join(" · ")}${m.variantCount > m.strengths.length ? ` · +${n(m.variantCount - m.strengths.length)}` : ""}`
                                : m.brandName && m.brandName !== (m.displayName || m.brandName)
                                  ? m.brandName
                                  : m.generic?.name ?? t("common.none")}
                            </p>
                          </td>
                          <td className="table-wrap-cell">
                            {m.generic ? (
                              <>
                                <span>{m.generic.name}</span>
                                <div>
                                  <span className={`badge badge-soft-${REF_STATUS_BADGE[m.generic.refStatus]} text-${REF_STATUS_BADGE[m.generic.refStatus]} mt-1`}>
                                    {t(refStatusKey(m.generic.refStatus))}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <span className="text-muted">{t("common.none")}</span>
                            )}
                          </td>
                          <td className="table-wrap-cell">{m.manufacturer ?? t("common.none")}</td>
                          <td><DosageFormBadge form={m.dosageForm} empty={t("common.none")} /></td>
                          <td className="table-wrap-cell">{catLabel(m.categoryCode)}</td>
                          <td className="text-nowrap">{priceText(m.priceMin, m.priceMax)}</td>
                          <td>
                            {m.originTag ? (
                              <span className={`badge badge-soft-${m.originTag === "VET_SOURCE" ? "success" : "info"} text-${m.originTag === "VET_SOURCE" ? "success" : "info"}`}>
                                {t(originKey(m.originTag))}
                              </span>
                            ) : (
                              t("common.none")
                            )}
                          </td>
                          <td>
                            <Link href={`/admin/medicines/${m.id}`} className="btn btn-light btn-sm" aria-label={t("med.view")} title={t("med.view")}>
                              <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <CardFooter className="border-top">
                  <Pagination
                    page={data.page}
                    pageSize={data.pageSize}
                    total={data.total}
                    loading={loading}
                    onPage={(p) => push({ page: p })}
                    onPageSize={(s) => push({ pageSize: s, page: 1 })}
                  />
                </CardFooter>
              </>
            ) : null}
          </Card>
        </Col>
      </Row>
    </>
  );
}
