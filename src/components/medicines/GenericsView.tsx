"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Form, Row } from "react-bootstrap";

import SortHeader from "@/components/medicines/SortHeader";
import StatCard from "@/components/medicines/StatCard";
import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { downloadCsv } from "@/lib/medicines/csv";
import { fetchGenericPage, fetchGenericStats } from "@/lib/medicines/api";
import { originKey, REF_STATUS_BADGE, refStatusKey } from "@/lib/medicines/labels";
import type { GenericFilters, GenericRow, GenericStats, Paged, RefStatus } from "@/lib/medicines/types";

const DEFAULT_PAGE_SIZE = 30;
const REF_ORDER: RefStatus[] = ["FOUND", "PARTIAL", "NOT_FOUND", "PENDING", "ERROR"];

function oneOf<T extends string>(v: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function readFilters(sp: URLSearchParams): GenericFilters {
  const page = Number.parseInt(sp.get("page") ?? "1", 10);
  const size = Number.parseInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10);
  const sort = oneOf(sp.get("sort"), ["name", "brands", "updated"] as const, "name");
  return {
    q: sp.get("q") ?? "",
    refStatus: oneOf(sp.get("refStatus"), ["", ...REF_ORDER] as const, ""),
    usage: oneOf(sp.get("usage"), ["", "used", "unused"] as const, ""),
    kind: oneOf(sp.get("kind"), ["", "single", "combo"] as const, ""),
    clinical: oneOf(sp.get("clinical"), ["", "set", "unset"] as const, ""),
    origin: oneOf(sp.get("origin"), ["", "HUMAN_ORIGIN", "VET_SOURCE"] as const, ""),
    sort,
    dir: oneOf(sp.get("dir"), ["asc", "desc"] as const, sort === "name" ? "asc" : "desc"),
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize: [30, 50, 100].includes(size) ? size : DEFAULT_PAGE_SIZE,
  };
}

function IngredientCell({ name }: Readonly<{ name: string }>) {
  const { t, n } = useI18n();
  const parts = name.split("+").map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return <span className="fw-medium text-break">{name}</span>;
  const shown = parts.slice(0, 4);
  return (
    <div title={name}>
      <div className="d-flex flex-wrap gap-1">
        {shown.map((p) => (
          <span key={p} className="badge bg-light text-dark border fw-normal fs-12">{p}</span>
        ))}
        {parts.length > shown.length ? <span className="badge bg-light text-muted border fw-normal fs-12">+{n(parts.length - shown.length)}</span> : null}
      </div>
      <span className="text-muted fs-12">{t("gx.col.ingredients", { n: n(parts.length) })}</span>
    </div>
  );
}

export function GenericsView() {
  const { t, n, date } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams.toString())), [searchParams]);

  const [qInput, setQInput] = useState(filters.q);
  const [seenQ, setSeenQ] = useState(filters.q);
  if (seenQ !== filters.q) {
    setSeenQ(filters.q);
    setQInput(filters.q);
  }
  const [stats, setStats] = useState<GenericStats | null>(null);
  const [data, setData] = useState<Paged<GenericRow> | null>(null);
  const [outcome, setOutcome] = useState<{ key: string; error: unknown } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const reqKey = `${JSON.stringify(filters)}#${reloadKey}`;
  const loading = outcome?.key !== reqKey;
  const failed = outcome && outcome.key === reqKey && outcome.error !== null;

  const push = useCallback(
    (patch: Partial<GenericFilters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams();
      if (next.q) sp.set("q", next.q);
      if (next.refStatus) sp.set("refStatus", next.refStatus);
      if (next.usage) sp.set("usage", next.usage);
      if (next.kind) sp.set("kind", next.kind);
      if (next.clinical) sp.set("clinical", next.clinical);
      if (next.origin) sp.set("origin", next.origin);
      if (next.sort !== "name") sp.set("sort", next.sort);
      if (next.dir !== (next.sort === "name" ? "asc" : "desc")) sp.set("dir", next.dir);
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
    fetchGenericStats()
      .then((s) => alive && setStats(s))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let alive = true;
    fetchGenericPage(filters)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setOutcome({ key: reqKey, error: null });
      })
      .catch((e: unknown) => {
        if (alive) setOutcome({ key: reqKey, error: e });
      });
    return () => {
      alive = false;
    };
  }, [filters, reqKey]);

  const hasFilter = Boolean(filters.q || filters.refStatus || filters.usage || filters.kind || filters.clinical || filters.origin);
  const onSort = (col: GenericFilters["sort"]) =>
    push(filters.sort === col ? { dir: filters.dir === "asc" ? "desc" : "asc", page: 1 } : { sort: col, dir: col === "name" ? "asc" : "desc", page: 1 });
  const days = (v: number | null) => (v === null ? t("common.notSet") : v === 0 ? t("common.noWithdrawal") : t("common.daysCount", { n: n(v) }));
  const refCount = (s: string) => stats?.refStatuses.find((r) => r.value === s)?.count ?? 0;
  const refFound = refCount("FOUND") + refCount("PARTIAL");
  const reload = () => setReloadKey((k) => k + 1);

  const exportCsv = async () => {
    setExporting(true);
    setExportError(false);
    try {
      const all: GenericRow[] = [];
      for (let page = 1; page <= 25; page++) {
        const d = await fetchGenericPage({ ...filters, page, pageSize: 100 });
        all.push(...d.items);
        if (all.length >= d.total || d.items.length === 0) break;
      }
      downloadCsv(
        `generics-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Code", "Generic", "Reference", "Brands", "Milk withdrawal (days)", "Meat withdrawal (days)", "Prescription required", "Doctor notes"],
        all.map((g) => [g.code, g.name, g.refStatus, g.brandCount, g.withdrawalMilkDays, g.withdrawalMeatDays, g.prescriptionRequired === null ? "" : g.prescriptionRequired ? "yes" : "no", g.doctorNotes]),
      );
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  const rows = data?.items ?? [];

  return (
    <>
      <PageTitle titleKey="med.title" />

      <Row className="mb-1">
        <StatCard
          icon="solar:test-tube-bold-duotone"
          name={t("gx.kpi.total")}
          value={stats ? n(stats.total) : "—"}
          note={stats ? t("gx.kpi.totalNote", { n: n(stats.combo) }) : undefined}
          active={!hasFilter}
          onClick={hasFilter ? () => router.replace(pathname, { scroll: false }) : undefined}
        />
        <StatCard
          icon="solar:check-circle-bold-duotone"
          variant="success"
          name={t("gx.kpi.used")}
          value={stats ? n(stats.used) : "—"}
          note={stats ? t("gx.kpi.usedNote", { n: n(stats.unused) }) : undefined}
          active={filters.usage === "used"}
          onClick={() => push({ usage: filters.usage === "used" ? "" : "used", page: 1 })}
        />
        <StatCard
          icon="solar:global-bold-duotone"
          variant="info"
          name={t("gx.kpi.ref")}
          value={stats ? n(refFound) : "—"}
          note={stats && stats.total ? t("gx.kpi.refNote", { pct: n(Math.round((refFound / stats.total) * 100)) }) : undefined}
        />
        <StatCard
          icon="solar:pills-2-bold-duotone"
          variant="warning"
          name={t("gx.kpi.doctor")}
          value={stats ? n(stats.withClinical) : "—"}
          note={stats ? t("gx.kpi.doctorNote", { n: n(stats.total - stats.withClinical) }) : undefined}
          active={filters.clinical === "unset"}
          onClick={() => push({ clinical: filters.clinical === "unset" ? "" : "unset", page: 1 })}
        />
      </Row>

      <Card>
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-start gap-2">
          <div>
            <CardTitle as="h4" className="mb-1">{t("med.gen.title")}</CardTitle>
            <p className="text-muted fs-13 mb-0">{t("med.gen.lead")}</p>
          </div>
          <div className="d-flex gap-2">
            <Button variant="light" size="sm" onClick={exportCsv} disabled={exporting || (data?.total ?? 0) === 0}>
              <IconifyIcon icon="solar:download-minimalistic-linear" className="align-middle fs-16 me-1" />
              {exporting ? t("ent.exporting") : t("ent.export")}
            </Button>
            <Link href="/admin/medicines/generics/new" className="btn btn-primary btn-sm">
              <IconifyIcon icon="solar:add-circle-linear" className="align-middle fs-16 me-1" />
              {t("med.gen.add")}
            </Link>
          </div>
        </CardHeader>

        <CardBody className="border-bottom">
          <div className="row g-2 align-items-center mb-2">
            <div className="col-lg-5">
              <div className="position-relative">
                <input
                  type="search"
                  className="form-control"
                  style={{ paddingLeft: 48 }}
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder={t("gx.search")}
                  aria-label={t("gx.search")}
                />
                <IconifyIcon icon="solar:magnifer-linear" className="position-absolute top-50 translate-middle-y ms-3 start-0 fs-18 text-muted" />
              </div>
            </div>
            {hasFilter ? (
              <div className="col-auto">
                <Button variant="link" size="sm" className="text-decoration-none" onClick={() => router.replace(pathname, { scroll: false })}>
                  <IconifyIcon icon="solar:close-circle-linear" className="align-middle fs-16 me-1" />
                  {t("ent.reset")}
                </Button>
              </div>
            ) : null}
            {exportError ? <div className="col-auto text-danger fs-13" role="alert">{t("ent.exportFailed")}</div> : null}
          </div>
          <div className="row g-2 row-cols-2 row-cols-md-3 row-cols-xl-5">
            <div className="col">
              <Form.Select size="sm" aria-label={t("gx.filter.ref")} value={filters.refStatus} onChange={(e) => push({ refStatus: e.target.value, page: 1 })}>
                <option value="">{t("gx.filter.ref")}: {t("ent.any")}</option>
                {REF_ORDER.map((s) => (
                  <option key={s} value={s}>{t(refStatusKey(s))} ({n(refCount(s))})</option>
                ))}
              </Form.Select>
            </div>
            <div className="col">
              <Form.Select size="sm" aria-label={t("gx.filter.usage")} value={filters.usage} onChange={(e) => push({ usage: e.target.value as GenericFilters["usage"], page: 1 })}>
                <option value="">{t("gx.filter.usage")}: {t("ent.any")}</option>
                <option value="used">{t("gx.usage.used")}{stats ? ` (${n(stats.used)})` : ""}</option>
                <option value="unused">{t("gx.usage.unused")}{stats ? ` (${n(stats.unused)})` : ""}</option>
              </Form.Select>
            </div>
            <div className="col">
              <Form.Select size="sm" aria-label={t("gx.filter.kind")} value={filters.kind} onChange={(e) => push({ kind: e.target.value as GenericFilters["kind"], page: 1 })}>
                <option value="">{t("gx.filter.kind")}: {t("ent.any")}</option>
                <option value="single">{t("gx.kind.single")}{stats ? ` (${n(stats.single)})` : ""}</option>
                <option value="combo">{t("gx.kind.combo")}{stats ? ` (${n(stats.combo)})` : ""}</option>
              </Form.Select>
            </div>
            <div className="col">
              <Form.Select size="sm" aria-label={t("gx.filter.clinical")} value={filters.clinical} onChange={(e) => push({ clinical: e.target.value as GenericFilters["clinical"], page: 1 })}>
                <option value="">{t("gx.filter.clinical")}: {t("ent.any")}</option>
                <option value="set">{t("gx.clinical.set")}</option>
                <option value="unset">{t("gx.clinical.unset")}</option>
              </Form.Select>
            </div>
            <div className="col">
              <Form.Select size="sm" aria-label={t("gx.filter.origin")} value={filters.origin} onChange={(e) => push({ origin: e.target.value as GenericFilters["origin"], page: 1 })}>
                <option value="">{t("gx.filter.origin")}: {t("ent.any")}</option>
                <option value="VET_SOURCE">{t(originKey("VET_SOURCE"))}</option>
                <option value="HUMAN_ORIGIN">{t(originKey("HUMAN_ORIGIN"))}</option>
              </Form.Select>
            </div>
          </div>
        </CardBody>

        {failed ? (
          <CardBody className="text-center py-5">
            <p className="mb-3" role="alert">{describeError(outcome.error, t, "med.loadFailed")}</p>
            <Button variant="primary" size="sm" onClick={reload}>{t("common.retry")}</Button>
          </CardBody>
        ) : data === null ? (
          <CardBody className="text-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
            {t("med.loading")}
          </CardBody>
        ) : rows.length === 0 && !loading ? (
          <CardBody className="text-center py-5 text-muted">{hasFilter ? t("ent.noMatch") : t("med.gen.empty")}</CardBody>
        ) : (
          <div className="table-responsive" style={{ opacity: loading ? 0.55 : 1, transition: "opacity .15s" }} aria-busy={loading}>
            <table className="table align-middle mb-0 table-hover table-centered">
              <thead className="bg-light-subtle">
                <tr>
                  <SortHeader label={t("med.gen.colName")} column="name" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th>{t("med.gen.colRef")}</th>
                  <SortHeader label={t("med.gen.colBrands")} column="brands" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th>{t("med.modal.milk")}</th>
                  <th>{t("med.modal.meat")}</th>
                  <th>{t("med.modal.rx")}</th>
                  <SortHeader label={t("gx.col.updated")} column="updated" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th className="text-end">{t("med.col.action")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => (
                  <tr key={g.id} role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={() => router.push(`/admin/medicines/generics/${g.id}`)} onKeyDown={(e) => (e.key === "Enter" ? router.push(`/admin/medicines/generics/${g.id}`) : undefined)}>
                    <td className="table-wrap-cell" style={{ minWidth: 220 }}>
                      <IngredientCell name={g.name} />
                    </td>
                    <td>
                      <span className={`badge badge-soft-${REF_STATUS_BADGE[g.refStatus]} text-${REF_STATUS_BADGE[g.refStatus]}`}>{t(refStatusKey(g.refStatus))}</span>
                    </td>
                    <td>
                      {g.brandCount > 0 ? <span className="badge badge-soft-primary text-primary">{n(g.brandCount)}</span> : <span className="text-muted">{n(0)}</span>}
                    </td>
                    <td className="text-nowrap">{days(g.withdrawalMilkDays)}</td>
                    <td className="text-nowrap">{days(g.withdrawalMeatDays)}</td>
                    <td className="text-nowrap">{g.prescriptionRequired === null ? t("common.notSet") : g.prescriptionRequired ? t("med.detail.rxYes") : t("med.detail.rxNo")}</td>
                    <td className="text-nowrap text-muted fs-13">{g.updatedAt ? date(g.updatedAt) : t("common.none")}</td>
                    <td className="text-end text-nowrap">
                      <Link href={`/admin/medicines/generics/${g.id}`} className="btn btn-light btn-sm me-1" onClick={(e) => e.stopPropagation()} aria-label={t("ent.view")} title={t("ent.view")}>
                        <IconifyIcon icon="solar:eye-linear" className="align-middle fs-16" />
                      </Link>
                      <Link href={`/admin/medicines/generics/${g.id}/edit`} className="btn btn-light btn-sm" onClick={(e) => e.stopPropagation()} aria-label={t("med.modal.edit")} title={t("med.modal.edit")}>
                        <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > 0 ? (
          <CardFooter>
            <Pagination page={filters.page} pageSize={filters.pageSize} total={data.total} loading={loading} onPage={(p) => push({ page: p })} onPageSize={(s) => push({ pageSize: s, page: 1 })} />
          </CardFooter>
        ) : null}
      </Card>

    </>
  );
}
