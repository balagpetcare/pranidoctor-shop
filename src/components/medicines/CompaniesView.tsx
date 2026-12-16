"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Form, Row } from "react-bootstrap";

import SortHeader from "@/components/medicines/SortHeader";
import StatCard from "@/components/medicines/StatCard";
import PageTitle from "@/components/PageTitle";
import Pagination from "@/components/Pagination";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { bulkCompanies, fetchCompanyPage, fetchCompanyStats } from "@/lib/medicines/api";
import { downloadCsv } from "@/lib/medicines/csv";
import type { CompanyFilters, CompanyRow, CompanyStats, Paged } from "@/lib/medicines/types";

const DEFAULT_PAGE_SIZE = 30;

function oneOf<T extends string>(v: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function readFilters(sp: URLSearchParams): CompanyFilters {
  const page = Number.parseInt(sp.get("page") ?? "1", 10);
  const size = Number.parseInt(sp.get("pageSize") ?? String(DEFAULT_PAGE_SIZE), 10);
  const sort = oneOf(sp.get("sort"), ["name", "medicines", "country", "updated"] as const, "name");
  return {
    q: sp.get("q") ?? "",
    status: oneOf(sp.get("status"), ["", "active", "inactive"] as const, ""),
    country: sp.get("country") ?? "",
    usage: oneOf(sp.get("usage"), ["", "with", "without"] as const, ""),
    sort,
    dir: oneOf(sp.get("dir"), ["asc", "desc"] as const, sort === "name" || sort === "country" ? "asc" : "desc"),
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize: [30, 50, 100].includes(size) ? size : DEFAULT_PAGE_SIZE,
  };
}

const defaultDir = (s: CompanyFilters["sort"]) => (s === "name" || s === "country" ? "asc" : "desc");

export function CompaniesView() {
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
  const [stats, setStats] = useState<CompanyStats | null>(null);
  const [data, setData] = useState<Paged<CompanyRow> | null>(null);
  const [outcome, setOutcome] = useState<{ key: string; error: unknown } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const reqKey = `${JSON.stringify(filters)}#${reloadKey}`;
  const loading = outcome?.key !== reqKey;
  const failed = outcome && outcome.key === reqKey && outcome.error !== null;

  const push = useCallback(
    (patch: Partial<CompanyFilters>) => {
      const next = { ...filters, ...patch };
      const sp = new URLSearchParams();
      if (next.q) sp.set("q", next.q);
      if (next.status) sp.set("status", next.status);
      if (next.country) sp.set("country", next.country);
      if (next.usage) sp.set("usage", next.usage);
      if (next.sort !== "name") sp.set("sort", next.sort);
      if (next.dir !== defaultDir(next.sort)) sp.set("dir", next.dir);
      if (next.page > 1) sp.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) sp.set("pageSize", String(next.pageSize));
      setSelected(new Set());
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
    fetchCompanyStats()
      .then((s) => alive && setStats(s))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let alive = true;
    fetchCompanyPage(filters)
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

  const hasFilter = Boolean(filters.q || filters.status || filters.country || filters.usage);
  const rows = data?.items ?? [];
  const reload = () => setReloadKey((k) => k + 1);
  const onSort = (col: CompanyFilters["sort"]) =>
    push(filters.sort === col ? { dir: filters.dir === "asc" ? "desc" : "asc", page: 1 } : { sort: col, dir: defaultDir(col), page: 1 });
  const countries = stats?.countries.filter((c) => c.value !== "-") ?? [];
  const noCountry = stats?.countries.find((c) => c.value === "-")?.count ?? 0;
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)));

  const runBulk = async (action: "activate" | "deactivate") => {
    setBulkBusy(true);
    setNotice(null);
    try {
      const r = await bulkCompanies({ ids: [...selected], action });
      setNotice({ tone: "success", text: t("cx.bulk.done", { n: n(r.updated) }) });
      setSelected(new Set());
      reload();
    } catch {
      setNotice({ tone: "danger", text: t("cx.bulk.failed") });
    } finally {
      setBulkBusy(false);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setExportError(false);
    try {
      const all: CompanyRow[] = [];
      for (let page = 1; page <= 25; page++) {
        const d = await fetchCompanyPage({ ...filters, page, pageSize: 100 });
        all.push(...d.items);
        if (all.length >= d.total || d.items.length === 0) break;
      }
      downloadCsv(
        `companies-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Code", "Company", "Country", "Contact", "Medicines", "Status", "Notes"],
        all.map((c) => [c.code, c.name, c.country, c.contact, c.medicineCount, c.isActive ? "active" : "inactive", c.notes]),
      );
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageTitle titleKey="med.title" />

      <Row className="mb-1">
        <StatCard
          icon="solar:buildings-2-bold-duotone"
          name={t("cx.kpi.total")}
          value={stats ? n(stats.total) : "—"}
          note={stats ? t("cx.kpi.totalNote", { n: n(stats.active) }) : undefined}
          active={!hasFilter}
          onClick={hasFilter ? () => router.replace(pathname, { scroll: false }) : undefined}
        />
        <StatCard
          icon="solar:pills-2-bold-duotone"
          variant="success"
          name={t("cx.kpi.with")}
          value={stats ? n(stats.withMedicines) : "—"}
          note={stats ? t("cx.kpi.withNote", { n: n(stats.withoutMedicines) }) : undefined}
          active={filters.usage === "with"}
          onClick={() => push({ usage: filters.usage === "with" ? "" : "with", page: 1 })}
        />
        <StatCard
          icon="solar:global-bold-duotone"
          variant="info"
          name={t("cx.kpi.countries")}
          value={stats ? n(countries.length) : "—"}
          note={stats ? t("cx.kpi.countriesNote", { n: n(noCountry) }) : undefined}
        />
        <StatCard
          icon="solar:danger-triangle-bold-duotone"
          variant="warning"
          name={t("cx.kpi.inactive")}
          value={stats ? n(stats.inactive) : "—"}
          note={t("cx.kpi.inactiveNote")}
          active={filters.status === "inactive"}
          onClick={() => push({ status: filters.status === "inactive" ? "" : "inactive", page: 1 })}
        />
      </Row>

      <Card>
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-start gap-2">
          <div>
            <CardTitle as="h4" className="mb-1">{t("med.co.title")}</CardTitle>
            <p className="text-muted fs-13 mb-0">{t("med.co.lead")}</p>
          </div>
          <div className="d-flex gap-2">
            <Button variant="light" size="sm" onClick={exportCsv} disabled={exporting || (data?.total ?? 0) === 0}>
              <IconifyIcon icon="solar:download-minimalistic-linear" className="align-middle fs-16 me-1" />
              {exporting ? t("ent.exporting") : t("ent.export")}
            </Button>
            <Link href="/admin/medicines/companies/new" className="btn btn-primary btn-sm">
              <IconifyIcon icon="solar:add-circle-linear" className="align-middle fs-16 me-1" />
              {t("med.co.add")}
            </Link>
          </div>
        </CardHeader>

        <CardBody className="border-bottom">
          <div className="row g-2 align-items-center">
            <div className="col-lg-4">
              <div className="position-relative">
                <input
                  type="search"
                  className="form-control"
                  style={{ paddingLeft: 48 }}
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder={t("cx.search")}
                  aria-label={t("cx.search")}
                />
                <IconifyIcon icon="solar:magnifer-linear" className="position-absolute top-50 translate-middle-y ms-3 start-0 fs-18 text-muted" />
              </div>
            </div>
            <div className="col-6 col-lg-2">
              <Form.Select aria-label={t("med.co.colStatus")} value={filters.status} onChange={(e) => push({ status: e.target.value as CompanyFilters["status"], page: 1 })}>
                <option value="">{t("med.co.colStatus")}: {t("ent.any")}</option>
                <option value="active">{t("med.co.active")}{stats ? ` (${n(stats.active)})` : ""}</option>
                <option value="inactive">{t("med.co.inactive")}{stats ? ` (${n(stats.inactive)})` : ""}</option>
              </Form.Select>
            </div>
            <div className="col-6 col-lg-2">
              <Form.Select aria-label={t("cx.filter.country")} value={filters.country} onChange={(e) => push({ country: e.target.value, page: 1 })}>
                <option value="">{t("cx.filter.country")}: {t("ent.any")}</option>
                {countries.map((c) => (
                  <option key={c.value} value={c.value}>{c.value} ({n(c.count)})</option>
                ))}
                {noCountry > 0 ? <option value="-">{t("cx.country.none")} ({n(noCountry)})</option> : null}
              </Form.Select>
            </div>
            <div className="col-6 col-lg-2">
              <Form.Select aria-label={t("cx.filter.usage")} value={filters.usage} onChange={(e) => push({ usage: e.target.value as CompanyFilters["usage"], page: 1 })}>
                <option value="">{t("cx.filter.usage")}: {t("ent.any")}</option>
                <option value="with">{t("cx.usage.with")}</option>
                <option value="without">{t("cx.usage.without")}</option>
              </Form.Select>
            </div>
            {hasFilter ? (
              <div className="col-auto">
                <Button variant="link" size="sm" className="text-decoration-none" onClick={() => router.replace(pathname, { scroll: false })}>
                  <IconifyIcon icon="solar:close-circle-linear" className="align-middle fs-16 me-1" />
                  {t("ent.reset")}
                </Button>
              </div>
            ) : null}
          </div>
          {exportError ? <div className="text-danger fs-13 mt-2" role="alert">{t("ent.exportFailed")}</div> : null}
        </CardBody>

        {notice ? (
          <CardBody className="pb-0">
            <Alert variant={notice.tone} dismissible onClose={() => setNotice(null)} className="mb-2" role={notice.tone === "danger" ? "alert" : "status"}>{notice.text}</Alert>
          </CardBody>
        ) : null}

        {selected.size > 0 ? (
          <div className="px-3 py-2 bg-primary-subtle border-bottom d-flex flex-wrap align-items-center gap-2">
            <strong>{t("ent.selected", { n: n(selected.size) })}</strong>
            <Button size="sm" variant="success" disabled={bulkBusy} onClick={() => runBulk("activate")}>{t("cx.bulk.activate")}</Button>
            <Button size="sm" variant="warning" disabled={bulkBusy} onClick={() => runBulk("deactivate")}>{t("cx.bulk.deactivate")}</Button>
            <Button size="sm" variant="link" className="text-decoration-none ms-auto" onClick={() => setSelected(new Set())}>{t("ent.clearSelection")}</Button>
          </div>
        ) : null}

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
          <CardBody className="text-center py-5 text-muted">{hasFilter ? t("ent.noMatch") : t("med.co.empty")}</CardBody>
        ) : (
          <div className="table-responsive" style={{ opacity: loading ? 0.55 : 1, transition: "opacity .15s" }} aria-busy={loading}>
            <table className="table align-middle mb-0 table-hover table-centered">
              <thead className="bg-light-subtle">
                <tr>
                  <th style={{ width: 40 }}>
                    <Form.Check type="checkbox" aria-label={t("ent.selectAll")} checked={allOnPage} onChange={toggleAll} />
                  </th>
                  <SortHeader label={t("med.co.colName")} column="name" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <SortHeader label={t("med.co.colCountry")} column="country" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th>{t("med.co.colContact")}</th>
                  <SortHeader label={t("med.co.colMedicines")} column="medicines" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th>{t("med.co.colStatus")}</th>
                  <SortHeader label={t("gx.col.updated")} column="updated" sort={filters.sort} dir={filters.dir} onSort={onSort} />
                  <th className="text-end">{t("med.col.action")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} role="button" tabIndex={0} style={{ cursor: "pointer" }} className={selected.has(c.id) ? "table-active" : undefined} onClick={() => router.push(`/admin/medicines/companies/${c.id}`)} onKeyDown={(e) => (e.key === "Enter" ? router.push(`/admin/medicines/companies/${c.id}`) : undefined)}>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Form.Check type="checkbox" aria-label={t("ent.selectRow", { name: c.name })} checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                    </td>
                    <td className="table-wrap-cell" style={{ minWidth: 200 }}>
                      <div className="fw-medium text-break">{c.name}</div>
                      <div className="text-muted fs-12">{c.code}</div>
                    </td>
                    <td>{c.country ?? t("common.none")}</td>
                    <td className="table-wrap-cell">{c.contact ?? t("common.none")}</td>
                    <td>{c.medicineCount > 0 ? <span className="badge badge-soft-primary text-primary">{n(c.medicineCount)}</span> : <span className="text-muted">{n(0)}</span>}</td>
                    <td>
                      <span className={`badge ${c.isActive ? "badge-soft-success text-success" : "badge-soft-secondary text-secondary"}`}>
                        {c.isActive ? t("med.co.active") : t("med.co.inactive")}
                      </span>
                    </td>
                    <td className="text-nowrap text-muted fs-13">{c.updatedAt ? date(c.updatedAt) : t("common.none")}</td>
                    <td className="text-end text-nowrap">
                      <Link href={`/admin/medicines/companies/${c.id}`} className="btn btn-light btn-sm me-1" onClick={(e) => e.stopPropagation()} aria-label={t("ent.view")} title={t("ent.view")}>
                        <IconifyIcon icon="solar:eye-linear" className="align-middle fs-16" />
                      </Link>
                      <Link href={`/admin/medicines/companies/${c.id}/edit`} className="btn btn-light btn-sm" onClick={(e) => e.stopPropagation()} aria-label={t("med.modal.edit")} title={t("med.modal.edit")}>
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
