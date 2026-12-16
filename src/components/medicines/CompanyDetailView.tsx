"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Row } from "react-bootstrap";

import DosageFormBadge from "@/components/medicines/DosageFormBadge";
import PageTitle from "@/components/PageTitle";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { CrumbLabel } from "@/context/useCrumbContext";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { describeError } from "@/lib/errors";
import { ApiError, fetchCompanyDetail } from "@/lib/medicines/api";
import { categoryKey } from "@/lib/medicines/labels";
import type { CompanyDetail } from "@/lib/medicines/types";

function Field({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="mb-3">
      <p className="text-muted fs-13 mb-1">{label}</p>
      <div className="text-dark text-break" style={{ whiteSpace: "pre-wrap" }}>{children}</div>
    </div>
  );
}

/** Read-only page for one company, with a link to its own edit page. */
export function CompanyDetailView() {
  const { t, n, date } = useI18n();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const saved = useSearchParams().get("saved");
  const [attempt, setAttempt] = useState(0);
  const reqKey = `${id ?? ""}#${attempt}`;
  const [result, setResult] = useState<{ key: string; c?: CompanyDetail; error?: { err: unknown; notFound: boolean } } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchCompanyDetail(id)
      .then((c) => alive && setResult({ key: reqKey, c }))
      .catch((e: unknown) => {
        if (alive) setResult({ key: reqKey, error: { err: e, notFound: e instanceof ApiError && e.status === 404 } });
      });
    return () => {
      alive = false;
    };
  }, [id, reqKey]);

  const current = result && result.key === reqKey ? result : null;
  const c = current?.c;
  const typeLabel = (v: string) => (v === "MEDICINE" || v === "SUPPLEMENT" ? t(`ent.type.${v}` as MessageKey) : v);

  return (
    <>
      <PageTitle titleKey="med.title" />
      <CrumbLabel id={id} text={c?.name} />

      {!current ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("med.loading")}
        </div>
      ) : current.error ? (
        <Card>
          <CardBody className="text-center py-5">
            <p className="mb-3" role="alert">{current.error.notFound ? t("cp.notFound") : describeError(current.error.err, t, "med.loadFailed")}</p>
            <div className="d-flex justify-content-center gap-2">
              {!current.error.notFound ? <Button size="sm" onClick={() => setAttempt((a) => a + 1)}>{t("common.retry")}</Button> : null}
              <Link href="/admin/medicines/companies" className="btn btn-light btn-sm">{t("cp.back")}</Link>
            </div>
          </CardBody>
        </Card>
      ) : c ? (
        <>
          {saved && !dismissed ? (
            <Alert variant="success" dismissible onClose={() => setDismissed(true)} role="status">{saved === "new" ? t("cp.created") : t("cp.saved")}</Alert>
          ) : null}

          <Card>
            <CardBody className="d-flex flex-wrap align-items-start justify-content-between gap-3">
              <div className="min-w-0">
                <p className="text-muted fs-12 text-uppercase mb-1">{t("med.co.title")}</p>
                <h3 className="mb-2 text-break">{c.name}</h3>
                <div className="d-flex flex-wrap gap-2">
                  <span className={`badge ${c.isActive ? "badge-soft-success text-success" : "badge-soft-secondary text-secondary"}`}>{c.isActive ? t("med.co.active") : t("med.co.inactive")}</span>
                  <span className="badge bg-light text-dark border fw-normal">{t("ent.code")}: {c.code}</span>
                  <span className="badge bg-light text-dark border fw-normal">{t("med.co.colMedicines")}: {n(c.medicineCount)}</span>
                </div>
              </div>
              <div className="d-flex gap-2">
                <Link href="/admin/medicines/companies" className="btn btn-light btn-sm">{t("cp.back")}</Link>
                <Link href={`/admin/medicines/companies/${c.id}/edit`} className="btn btn-primary btn-sm">
                  <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16 me-1" />
                  {t("med.modal.edit")}
                </Link>
              </div>
            </CardBody>
          </Card>

          <Row>
            <Col lg={8}>
              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{t("cx.drawer.medicines")}</CardTitle></CardHeader>
                {c.medicines.length === 0 ? (
                  <CardBody className="text-muted">{t("cx.drawer.noMedicines")}</CardBody>
                ) : (
                  <>
                    <div className="table-responsive">
                      <table className="table align-middle mb-0 table-hover table-centered">
                        <thead className="bg-light-subtle">
                          <tr>
                            <th>{t("med.col.brand")}</th>
                            <th>{t("med.col.generic")}</th>
                            <th>{t("med.col.form")}</th>
                            <th>{t("med.col.category")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {c.medicines.map((m) => (
                            <tr key={m.id}>
                              <td className="table-wrap-cell">
                                <Link href={`/admin/medicines/${m.id}`} className="fw-medium text-reset text-break">{m.displayName || m.brandName}</Link>
                                {m.productType === "SUPPLEMENT" ? <span className="badge badge-soft-info text-info ms-2">{t("ent.type.SUPPLEMENT")}</span> : null}
                              </td>
                              <td className="table-wrap-cell">{m.generic ? <Link href={`/admin/medicines/generics/${m.generic.id}`} className="text-reset">{m.generic.name}</Link> : t("common.none")}</td>
                              <td><DosageFormBadge form={m.dosageForm} empty={t("common.none")} size={26} /></td>
                              <td className="table-wrap-cell">{m.categoryCode && categoryKey(m.categoryCode) ? t(categoryKey(m.categoryCode)!) : t("common.none")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {c.medicineCount > c.medicines.length ? (
                      <CardBody className="py-2 text-muted fs-13">{t("cx.drawer.moreMedicines", { shown: n(c.medicines.length), total: n(c.medicineCount) })}</CardBody>
                    ) : null}
                  </>
                )}
              </Card>
            </Col>

            <Col lg={4}>
              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{t("cp.section.profile")}</CardTitle></CardHeader>
                <CardBody>
                  <Field label={t("med.co.colCountry")}>{c.country ?? t("common.none")}</Field>
                  <Field label={t("cx.drawer.contact")}>{c.contact ?? t("common.none")}</Field>
                  <Field label={t("cx.drawer.notes")}>{c.notes ?? t("common.none")}</Field>
                  <p className="text-muted fs-12 mb-0">{t("ent.created")} {date(c.createdAt)} · {t("ent.updated")} {date(c.updatedAt)}</p>
                </CardBody>
              </Card>
              {c.byType.length > 0 || c.byCategory.length > 0 ? (
                <Card>
                  <CardBody>
                    {c.byType.length > 0 ? (
                      <>
                        <h6 className="text-muted text-uppercase fs-12 mb-2">{t("cx.drawer.byType")}</h6>
                        <div className="d-flex flex-wrap gap-2 mb-3">
                          {c.byType.map((r) => (
                            <span key={r.value} className="badge bg-light text-dark border fw-normal fs-12">{typeLabel(r.value)} · {n(r.count)}</span>
                          ))}
                        </div>
                      </>
                    ) : null}
                    {c.byCategory.length > 0 ? (
                      <>
                        <h6 className="text-muted text-uppercase fs-12 mb-2">{t("cx.drawer.byCategory")}</h6>
                        {c.byCategory.map((r) => {
                          const k = categoryKey(r.value);
                          const pct = c.medicineCount ? Math.round((r.count / c.medicineCount) * 100) : 0;
                          return (
                            <div key={r.value} className="mb-2">
                              <div className="d-flex justify-content-between fs-13"><span>{k ? t(k) : r.value}</span><span className="text-muted">{n(r.count)}</span></div>
                              <div className="progress" style={{ height: 5 }}><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
                            </div>
                          );
                        })}
                      </>
                    ) : null}
                  </CardBody>
                </Card>
              ) : null}
            </Col>
          </Row>
        </>
      ) : null}
    </>
  );
}
