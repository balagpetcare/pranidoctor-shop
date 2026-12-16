"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Offcanvas } from "react-bootstrap";

import DosageFormBadge from "@/components/medicines/DosageFormBadge";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { describeError } from "@/lib/errors";
import { fetchGenericDetail } from "@/lib/medicines/api";
import { categoryKey, originKey, REF_STATUS_BADGE, refStatusKey } from "@/lib/medicines/labels";
import type { GenericDetail, GenericRow } from "@/lib/medicines/types";

type Loaded = { id: string; detail: GenericDetail | null; error: unknown };

/** Side panel with everything about one generic: ingredients, doctor values, reference state and the brands that use it. */
export default function GenericDrawer({
  id,
  version,
  onHide,
  onEdit,
}: Readonly<{ id: string | null; version: number; onHide: () => void; onEdit: (row: GenericRow) => void }>) {
  const { t, n, date } = useI18n();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [retry, setRetry] = useState(0);
  const key = id ? `${id}#${version}#${retry}` : null;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !key) return;
    let alive = true;
    fetchGenericDetail(id)
      .then((detail) => {
        if (!alive) return;
        setLoaded({ id, detail, error: null });
        setLoadedKey(key);
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setLoaded({ id, detail: null, error });
        setLoadedKey(key);
      });
    return () => {
      alive = false;
    };
  }, [id, key]);

  const loading = id !== null && loadedKey !== key;
  const detail = !loading && loaded?.id === id ? loaded.detail : null;
  const error = !loading && loaded?.id === id ? loaded.error : null;
  const days = (v: number | null) => (v === null ? t("common.notSet") : v === 0 ? t("common.noWithdrawal") : t("common.daysCount", { n: n(v) }));
  const parts = detail ? detail.name.split("+").map((x) => x.trim()).filter(Boolean) : [];

  return (
    <Offcanvas show={id !== null} onHide={onHide} placement="end" style={{ width: "min(560px, 100vw)" }}>
      <Offcanvas.Header closeButton closeLabel={t("ent.close")} className="border-bottom">
        <Offcanvas.Title as="div" className="min-w-0">
          <div className="fs-12 text-muted text-uppercase">{t("med.gen.title")}</div>
          <div className="h5 mb-0 text-break">{detail?.name ?? " "}</div>
        </Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        {loading ? (
          <div className="text-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
            {t("med.loading")}
          </div>
        ) : error ? (
          <div className="text-center py-5">
            <p className="mb-3" role="alert">{describeError(error, t, "med.loadFailed")}</p>
            <Button size="sm" onClick={() => setRetry((r) => r + 1)}>{t("common.retry")}</Button>
          </div>
        ) : detail ? (
          <div className="d-flex flex-column gap-4">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className={`badge badge-soft-${REF_STATUS_BADGE[detail.refStatus]} text-${REF_STATUS_BADGE[detail.refStatus]}`}>{t(refStatusKey(detail.refStatus))}</span>
              <span className="badge bg-light text-dark border fw-normal">{t("ent.code")}: {detail.code}</span>
              <span className="badge bg-light text-dark border fw-normal">{t("med.gen.colBrands")}: {n(detail.medicineCount)}</span>
              <Button variant="primary" size="sm" className="ms-auto" onClick={() => onEdit({ ...detail, brandCount: detail.medicineCount })}>
                <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16 me-1" />
                {t("gx.drawer.edit")}
              </Button>
            </div>

            {parts.length > 1 ? (
              <section>
                <h6 className="text-muted text-uppercase fs-12 mb-2">{t("gx.drawer.ingredients")} · {t("gx.col.ingredients", { n: n(parts.length) })}</h6>
                <div className="d-flex flex-wrap gap-1">
                  {parts.map((p) => (
                    <span key={p} className="badge bg-light text-dark border fw-normal fs-12">{p}</span>
                  ))}
                </div>
              </section>
            ) : null}

            <section>
              <h6 className="text-muted text-uppercase fs-12 mb-2">{t("gx.drawer.clinical")}</h6>
              <div className="row g-2">
                <div className="col-4"><div className="border rounded p-2 h-100"><div className="text-muted fs-12">{t("med.modal.milk")}</div><div className="fw-medium">{days(detail.withdrawalMilkDays)}</div></div></div>
                <div className="col-4"><div className="border rounded p-2 h-100"><div className="text-muted fs-12">{t("med.modal.meat")}</div><div className="fw-medium">{days(detail.withdrawalMeatDays)}</div></div></div>
                <div className="col-4">
                  <div className="border rounded p-2 h-100">
                    <div className="text-muted fs-12">{t("med.modal.rx")}</div>
                    <div className="fw-medium">{detail.prescriptionRequired === null ? t("common.notSet") : detail.prescriptionRequired ? t("med.detail.rxYes") : t("med.detail.rxNo")}</div>
                  </div>
                </div>
              </div>
              <div className="mt-2">
                <div className="text-muted fs-12">{t("gx.drawer.notes")}</div>
                <div className="text-break" style={{ whiteSpace: "pre-wrap" }}>{detail.doctorNotes ?? t("common.notSet")}</div>
              </div>
            </section>

            <section>
              <h6 className="text-muted text-uppercase fs-12 mb-2">{t("gx.drawer.ref")}</h6>
              <div className="fs-14">
                {detail.refSource ? `${detail.refSource} · ` : ""}
                {detail.refFetchedAt ? t("gx.drawer.refFetched", { date: date(detail.refFetchedAt) }) : t("gx.drawer.refNever")}
              </div>
              <div className="text-muted fs-12 mt-1">{t("ent.created")} {date(detail.createdAt)} · {t("ent.updated")} {date(detail.updatedAt)}</div>
            </section>

            <section>
              <h6 className="text-muted text-uppercase fs-12 mb-2">{t("gx.drawer.brands")}</h6>
              {detail.medicines.length === 0 ? (
                <p className="text-muted mb-0">{t("gx.drawer.noBrands")}</p>
              ) : (
                <>
                  <ul className="list-unstyled mb-2">
                    {detail.medicines.map((m) => (
                      <li key={m.id} className="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom">
                        <div className="min-w-0">
                          <Link href={`/admin/medicines/${m.id}`} className="fw-medium text-reset text-break">{m.displayName || m.brandName}</Link>
                          <div className="text-muted fs-12">
                            {m.company?.name ?? t("common.none")}
                            {m.categoryCode && categoryKey(m.categoryCode) ? ` · ${t(categoryKey(m.categoryCode)!)}` : ""}
                            {m.originTag ? ` · ${t(originKey(m.originTag))}` : ""}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                          {m.productType === "SUPPLEMENT" ? <span className="badge badge-soft-info text-info">{t("ent.type.SUPPLEMENT")}</span> : null}
                          <DosageFormBadge form={m.dosageForm} empty={t("common.none")} size={26} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  {detail.medicineCount > detail.medicines.length ? (
                    <div className="text-muted fs-12">{t("gx.drawer.moreBrands", { shown: n(detail.medicines.length), total: n(detail.medicineCount) })}</div>
                  ) : null}
                </>
              )}
            </section>
          </div>
        ) : null}
      </Offcanvas.Body>
    </Offcanvas>
  );
}
