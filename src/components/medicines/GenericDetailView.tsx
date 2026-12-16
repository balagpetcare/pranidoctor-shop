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
import { describeError } from "@/lib/errors";
import { ApiError, fetchGenericDetail } from "@/lib/medicines/api";
import { categoryKey, originKey, REF_STATUS_BADGE, refStatusKey } from "@/lib/medicines/labels";
import type { GenericDetail } from "@/lib/medicines/types";

function Field({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="mb-3">
      <p className="text-muted fs-13 mb-1">{label}</p>
      <div className="text-dark text-break" style={{ whiteSpace: "pre-wrap" }}>{children}</div>
    </div>
  );
}

/** Read-only page for one generic, with a link to its own edit page. */
export function GenericDetailView() {
  const { t, n, date } = useI18n();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const saved = useSearchParams().get("saved");
  const [attempt, setAttempt] = useState(0);
  const reqKey = `${id ?? ""}#${attempt}`;
  const [result, setResult] = useState<{ key: string; g?: GenericDetail; error?: { err: unknown; notFound: boolean } } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchGenericDetail(id)
      .then((g) => alive && setResult({ key: reqKey, g }))
      .catch((e: unknown) => {
        if (alive) setResult({ key: reqKey, error: { err: e, notFound: e instanceof ApiError && e.status === 404 } });
      });
    return () => {
      alive = false;
    };
  }, [id, reqKey]);

  const current = result && result.key === reqKey ? result : null;
  const g = current?.g;
  const days = (v: number | null) => (v === null ? t("common.notSet") : v === 0 ? t("common.noWithdrawal") : t("common.daysCount", { n: n(v) }));
  const parts = g ? g.name.split("+").map((x) => x.trim()).filter(Boolean) : [];

  return (
    <>
      <PageTitle titleKey="med.title" />
      <CrumbLabel id={id} text={g?.name} />

      {!current ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("med.loading")}
        </div>
      ) : current.error ? (
        <Card>
          <CardBody className="text-center py-5">
            <p className="mb-3" role="alert">{current.error.notFound ? t("gp.notFound") : describeError(current.error.err, t, "med.loadFailed")}</p>
            <div className="d-flex justify-content-center gap-2">
              {!current.error.notFound ? <Button size="sm" onClick={() => setAttempt((a) => a + 1)}>{t("common.retry")}</Button> : null}
              <Link href="/admin/medicines/generics" className="btn btn-light btn-sm">{t("gp.back")}</Link>
            </div>
          </CardBody>
        </Card>
      ) : g ? (
        <>
          {saved && !dismissed ? (
            <Alert variant="success" dismissible onClose={() => setDismissed(true)} role="status">{saved === "new" ? t("gp.created") : t("gp.saved")}</Alert>
          ) : null}

          <Card>
            <CardBody className="d-flex flex-wrap align-items-start justify-content-between gap-3">
              <div className="min-w-0">
                <p className="text-muted fs-12 text-uppercase mb-1">{t("med.gen.title")}</p>
                <h3 className="mb-2 text-break">{g.name}</h3>
                <div className="d-flex flex-wrap gap-2">
                  <span className={`badge badge-soft-${REF_STATUS_BADGE[g.refStatus]} text-${REF_STATUS_BADGE[g.refStatus]}`}>{t(refStatusKey(g.refStatus))}</span>
                  <span className="badge bg-light text-dark border fw-normal">{t("ent.code")}: {g.code}</span>
                  <span className="badge bg-light text-dark border fw-normal">{t("med.gen.colBrands")}: {n(g.medicineCount)}</span>
                </div>
              </div>
              <div className="d-flex gap-2">
                <Link href="/admin/medicines/generics" className="btn btn-light btn-sm">{t("gp.back")}</Link>
                <Link href={`/admin/medicines/generics/${g.id}/edit`} className="btn btn-primary btn-sm">
                  <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16 me-1" />
                  {t("med.modal.edit")}
                </Link>
              </div>
            </CardBody>
          </Card>

          <Row>
            <Col lg={8}>
              {parts.length > 1 ? (
                <Card>
                  <CardHeader><CardTitle as="h5" className="mb-0">{t("gx.drawer.ingredients")} · {t("gx.col.ingredients", { n: n(parts.length) })}</CardTitle></CardHeader>
                  <CardBody className="d-flex flex-wrap gap-2">
                    {parts.map((p) => (
                      <span key={p} className="badge bg-light text-dark border fw-normal fs-13">{p}</span>
                    ))}
                  </CardBody>
                </Card>
              ) : null}

              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{t("gx.drawer.brands")}</CardTitle></CardHeader>
                {g.medicines.length === 0 ? (
                  <CardBody className="text-muted">{t("gx.drawer.noBrands")}</CardBody>
                ) : (
                  <>
                    <div className="table-responsive">
                      <table className="table align-middle mb-0 table-hover table-centered">
                        <thead className="bg-light-subtle">
                          <tr>
                            <th>{t("med.col.brand")}</th>
                            <th>{t("med.col.company")}</th>
                            <th>{t("med.col.form")}</th>
                            <th>{t("med.col.category")}</th>
                            <th>{t("med.col.origin")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.medicines.map((m) => (
                            <tr key={m.id}>
                              <td className="table-wrap-cell">
                                <Link href={`/admin/medicines/${m.id}`} className="fw-medium text-reset text-break">{m.displayName || m.brandName}</Link>
                                {m.productType === "SUPPLEMENT" ? <span className="badge badge-soft-info text-info ms-2">{t("ent.type.SUPPLEMENT")}</span> : null}
                              </td>
                              <td>{m.company ? <Link href={`/admin/medicines/companies/${m.company.id}`} className="text-reset">{m.company.name}</Link> : t("common.none")}</td>
                              <td><DosageFormBadge form={m.dosageForm} empty={t("common.none")} size={26} /></td>
                              <td className="table-wrap-cell">{m.categoryCode && categoryKey(m.categoryCode) ? t(categoryKey(m.categoryCode)!) : t("common.none")}</td>
                              <td>{m.originTag ? t(originKey(m.originTag)) : t("common.none")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {g.medicineCount > g.medicines.length ? (
                      <CardBody className="py-2 text-muted fs-13">{t("gx.drawer.moreBrands", { shown: n(g.medicines.length), total: n(g.medicineCount) })}</CardBody>
                    ) : null}
                  </>
                )}
              </Card>
            </Col>

            <Col lg={4}>
              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{t("gx.drawer.clinical")}</CardTitle></CardHeader>
                <CardBody>
                  <p className="text-muted fs-13">{t("gp.clinicalHint")}</p>
                  <Field label={t("med.modal.milk")}>{days(g.withdrawalMilkDays)}</Field>
                  <Field label={t("med.modal.meat")}>{days(g.withdrawalMeatDays)}</Field>
                  <Field label={t("med.modal.rx")}>{g.prescriptionRequired === null ? t("common.notSet") : g.prescriptionRequired ? t("med.detail.rxYes") : t("med.detail.rxNo")}</Field>
                  <Field label={t("gx.drawer.notes")}>{g.doctorNotes ?? t("common.notSet")}</Field>
                </CardBody>
              </Card>
              <Card>
                <CardHeader><CardTitle as="h5" className="mb-0">{t("gx.drawer.ref")}</CardTitle></CardHeader>
                <CardBody>
                  <Field label={t("med.gen.colRef")}>{t(refStatusKey(g.refStatus))}</Field>
                  <Field label="">{g.refSource ? `${g.refSource} · ` : ""}{g.refFetchedAt ? t("gx.drawer.refFetched", { date: date(g.refFetchedAt) }) : t("gx.drawer.refNever")}</Field>
                  <p className="text-muted fs-12 mb-0">{t("ent.created")} {date(g.createdAt)} · {t("ent.updated")} {date(g.updatedAt)}</p>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      ) : null}
    </>
  );
}
