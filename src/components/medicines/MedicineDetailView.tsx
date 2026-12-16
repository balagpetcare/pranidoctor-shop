"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, CardBody, CardHeader, CardTitle, Col, Row } from "react-bootstrap";

import DosageFormBadge from "@/components/medicines/DosageFormBadge";
import MedicineStatusPanel from "@/components/medicines/MedicineStatusPanel";
import PageTitle from "@/components/PageTitle";
import { CrumbLabel } from "@/context/useCrumbContext";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { ApiError, fetchMedicine, saveGenericClinical, saveMedicineClinical } from "@/lib/medicines/api";
import { categoryKey, originKey } from "@/lib/medicines/labels";
import { REVIEW_BADGE, reviewKey } from "@/lib/medicines/review";
import type { ClinicalValues, MedicineDetail } from "@/lib/medicines/types";

import { ClinicalForm } from "./ClinicalForm";
import { RefPanel } from "./RefPanel";

function Field({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="mb-3">
      <p className="text-muted fs-13 mb-1">{label}</p>
      <div className="text-dark" style={{ wordBreak: "break-word" }}>{children || "—"}</div>
    </div>
  );
}

export function MedicineDetailView() {
  const { t, n, money } = useI18n();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [key, setKey] = useState(0);
  const reqKey = `${id ?? ""}#${key}`;
  const [result, setResult] = useState<{ key: string; m?: MedicineDetail; error?: { err: unknown; notFound: boolean } } | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchMedicine(id)
      .then((d) => alive && setResult({ key: reqKey, m: d }))
      .catch((e: unknown) => {
        if (alive) setResult({ key: reqKey, error: { err: e, notFound: e instanceof ApiError && e.status === 404 } });
      });
    return () => {
      alive = false;
    };
  }, [id, reqKey]);

  const current = result && result.key === reqKey ? result : null;

  // keep the "effective" panel in step after a save without refetching
  const applySaved = (scope: "brand" | "generic", v: ClinicalValues) =>
    setResult((r) => {
      if (!r?.m) return r;
      const pick: ClinicalValues = {
        withdrawalMilkDays: v.withdrawalMilkDays,
        withdrawalMeatDays: v.withdrawalMeatDays,
        prescriptionRequired: v.prescriptionRequired,
        doctorNotes: v.doctorNotes,
      };
      return scope === "brand"
        ? { ...r, m: { ...r.m, ...pick } }
        : { ...r, m: { ...r.m, generic: r.m.generic ? { ...r.m.generic, ...pick } : r.m.generic } };
    });
  const m = current?.m ?? null;
  const error = current?.error ?? null;

  const back = (
    <Link href="/admin/medicines" className="btn btn-light btn-sm">
      <IconifyIcon icon="solar:arrow-left-linear" className="align-middle fs-16 me-1" />
      {t("common.back")}
    </Link>
  );

  if (error) {
    return (
      <>
        <PageTitle titleKey="med.detail.title" />
        <Card>
          <CardBody className="text-center py-5">
            <IconifyIcon icon="solar:danger-triangle-bold-duotone" className="fs-48 text-danger" />
            {error.notFound ? (
              <>
                <h5 className="mt-2">{t("med.detail.notFoundTitle")}</h5>
                <p className="text-muted mb-3">{t("med.detail.notFoundText")}</p>
                {back}
              </>
            ) : (
              <>
                <p className="mt-2 mb-3" role="alert">{describeError(error.err, t, "med.detail.loadFailed")}</p>
                <Button variant="primary" size="sm" onClick={() => setKey((k) => k + 1)}>{t("common.retry")}</Button>
              </>
            )}
          </CardBody>
        </Card>
      </>
    );
  }
  if (!m) {
    return (
      <>
        <PageTitle titleKey="med.detail.title" />
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
          {t("common.loading")}
        </div>
      </>
    );
  }

  const g = m.generic;
  const eff = {
    milk: m.withdrawalMilkDays ?? g?.withdrawalMilkDays ?? null,
    meat: m.withdrawalMeatDays ?? g?.withdrawalMeatDays ?? null,
    rx: m.prescriptionRequired ?? g?.prescriptionRequired ?? null,
  };
  const days = (v: number | null) => (v === null ? t("common.notSet") : v === 0 ? t("common.noWithdrawal") : t("common.daysCount", { n: n(v) }));
  const stockLabel = (s: string | null) => (s === "IN_STOCK" ? t("med.detail.stock.IN_STOCK") : s === "OUT_OF_STOCK" ? t("med.detail.stock.OUT_OF_STOCK") : t("med.detail.stock.unknown"));
  const cat = m.categoryCode ? (categoryKey(m.categoryCode) ? t(categoryKey(m.categoryCode)!) : m.categoryCode) : "";

  return (
    <>
      <PageTitle titleKey="med.detail.title" />
      <CrumbLabel id={id} text={m.displayName || m.brandName} />

      <div className="page-title-box">
        <div>
          <h4 className="fw-bold mb-1" style={{ wordBreak: "break-word" }}>{m.brandName}</h4>
          <div className="d-flex flex-wrap align-items-center gap-2 text-muted">
            {m.originTag ? (
              <span className={`badge badge-soft-${m.originTag === "VET_SOURCE" ? "success" : "info"} text-${m.originTag === "VET_SOURCE" ? "success" : "info"}`}>
                {t(originKey(m.originTag))}
              </span>
            ) : null}
            <span className={`badge badge-soft-${REVIEW_BADGE[m.reviewStatus]} text-${REVIEW_BADGE[m.reviewStatus]}`}>{t(reviewKey(m.reviewStatus))}</span>
            {m.dosageForm ? <DosageFormBadge form={m.dosageForm} empty="" size={26} /> : null}
            <span>{m.manufacturer ?? ""}</span>
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link href={`/admin/medicines/${m.id}/edit`} className="btn btn-outline-primary btn-sm">
            <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16 me-1" />
            {t("med.edit")}
          </Link>
          {back}
        </div>
      </div>

      <Row>
        <Col xl={8}>
          <Card>
            <CardHeader><CardTitle as="h5">{t("med.detail.identity")}</CardTitle></CardHeader>
            <CardBody>
              <Row>
                <Col sm={6}><Field label={t("med.detail.generic")}>{g?.name}</Field></Col>
                <Col sm={6}><Field label={t("med.detail.company")}>{m.manufacturer}</Field></Col>
                <Col sm={6}><Field label={t("med.detail.category")}>{cat}</Field></Col>
                <Col sm={6}><Field label={t("med.detail.form")}>{m.dosageForm ? <DosageFormBadge form={m.dosageForm} empty="" size={26} /> : null}</Field></Col>
                <Col sm={6}><Field label={t("med.detail.species")}>{m.speciesHint.length ? m.speciesHint.join(", ") : ""}</Field></Col>
                <Col sm={6}><Field label={t("med.detail.code")}><code className="fs-13">{m.code}</code></Field></Col>
                {g && m.siblingBrands > 1 ? (
                  <Col sm={6}><Field label={t("med.detail.siblings")}>{t("med.detail.siblingsValue", { n: n(m.siblingBrands) })}</Field></Col>
                ) : null}
                {m.originTag === "VET_SOURCE" && m.notes ? (
                  <Col sm={6}><Field label={t("med.detail.sourceCategory")}>{m.notes.replace(/^Original subcategory:\s*/i, "")}</Field></Col>
                ) : null}
              </Row>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle as="h5">{t("med.detail.variants", { n: n(m.variants.length) })}</CardTitle></CardHeader>
            <div className="table-responsive">
              <table className="table align-middle mb-0 table-hover table-centered">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>{t("med.detail.var.name")}</th>
                    <th>{t("med.detail.var.strength")}</th>
                    <th>{t("med.detail.var.pack")}</th>
                    <th>{t("med.detail.var.price")}</th>
                    <th>{t("med.detail.var.stock")}</th>
                    <th>{t("med.detail.var.source")}</th>
                  </tr>
                </thead>
                <tbody>
                  {m.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="table-wrap-cell">{v.name}</td>
                      <td>{v.strength ?? t("common.none")}</td>
                      <td className="text-nowrap">{v.packSize ? `${v.packSize}${v.packUnit ? ` ${v.packUnit}` : ""}` : t("common.none")}</td>
                      <td className="text-nowrap">{v.priceRefBdt !== null ? money(v.priceRefBdt) : t("common.none")}</td>
                      <td>{stockLabel(v.stockStatus)}</td>
                      <td>
                        {v.listing?.url ? (
                          <a href={v.listing.url} target="_blank" rel="noopener noreferrer">
                            {v.listing.source ?? t("common.link")} <IconifyIcon icon="solar:square-arrow-right-up-linear" className="align-text-bottom" />
                          </a>
                        ) : (
                          t("common.none")
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {g ? (
            <RefPanel status={g.refStatus} components={g.refComponents} fetchedAt={g.refFetchedAt} />
          ) : (
            <Card>
              <CardHeader><CardTitle as="h5">{t("ref.title")}</CardTitle></CardHeader>
              <CardBody><p className="text-muted mb-0">{t("med.detail.noGeneric")}</p></CardBody>
            </Card>
          )}
        </Col>

        <Col xl={4}>
          <MedicineStatusPanel medicine={m} onChanged={(next) => setResult({ key: reqKey, m: next })} />

          <Card>
            <CardHeader><CardTitle as="h5">{t("med.detail.effective")}</CardTitle></CardHeader>
            <CardBody>
              <Field label={t("med.detail.milk")}>{days(eff.milk)}</Field>
              <Field label={t("med.detail.meat")}>{days(eff.meat)}</Field>
              <Field label={t("med.detail.rx")}>{eff.rx === null ? t("common.notSet") : eff.rx ? t("med.detail.rxYes") : t("med.detail.rxNo")}</Field>
              <p className="text-muted fs-13 mb-0">{t("med.detail.effectiveNote")}</p>
            </CardBody>
          </Card>

          <ClinicalForm
            key={`brand-${m.id}`}
            idPrefix={`brand-${m.id}`}
            title={t("clin.brandTitle")}
            description={t("clin.brandText")}
            initial={m}
            onSave={async (v) => {
              const res = await saveMedicineClinical(m.id, v);
              applySaved("brand", res);
              return res;
            }}
          />

          {g ? (
            <ClinicalForm
              key={`generic-${g.id}`}
              idPrefix={`generic-${g.id}`}
              title={t("clin.genericTitle")}
              description={t("clin.genericText", { n: n(m.siblingBrands) })}
              initial={g}
              onSave={async (v) => {
                const res = await saveGenericClinical(g.id, v);
                applySaved("generic", res);
                return res;
              }}
            />
          ) : null}
        </Col>
      </Row>
    </>
  );
}
