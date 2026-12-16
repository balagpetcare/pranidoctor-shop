"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Offcanvas } from "react-bootstrap";

import DosageFormBadge from "@/components/medicines/DosageFormBadge";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { describeError } from "@/lib/errors";
import { fetchCompanyDetail } from "@/lib/medicines/api";
import { categoryKey } from "@/lib/medicines/labels";
import type { CompanyDetail, CompanyRow } from "@/lib/medicines/types";

type Loaded = { id: string; detail: CompanyDetail | null; error: unknown };

/** Side panel with one company: contact, how its medicines split by type and category, and the medicines themselves. */
export default function CompanyDrawer({
  id,
  version,
  onHide,
  onEdit,
}: Readonly<{ id: string | null; version: number; onHide: () => void; onEdit: (row: CompanyRow) => void }>) {
  const { t, n, date } = useI18n();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const key = id ? `${id}#${version}#${retry}` : null;

  useEffect(() => {
    if (!id || !key) return;
    let alive = true;
    fetchCompanyDetail(id)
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
  const typeLabel = (v: string) => (v === "MEDICINE" || v === "SUPPLEMENT" ? t(`ent.type.${v}` as MessageKey) : v);

  return (
    <Offcanvas show={id !== null} onHide={onHide} placement="end" style={{ width: "min(560px, 100vw)" }}>
      <Offcanvas.Header closeButton closeLabel={t("ent.close")} className="border-bottom">
        <Offcanvas.Title as="div" className="min-w-0">
          <div className="fs-12 text-muted text-uppercase">{t("med.co.title")}</div>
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
              <span className={`badge ${detail.isActive ? "badge-soft-success text-success" : "badge-soft-secondary text-secondary"}`}>{detail.isActive ? t("med.co.active") : t("med.co.inactive")}</span>
              <span className="badge bg-light text-dark border fw-normal">{t("ent.code")}: {detail.code}</span>
              <span className="badge bg-light text-dark border fw-normal">{t("med.co.colMedicines")}: {n(detail.medicineCount)}</span>
              <Button variant="primary" size="sm" className="ms-auto" onClick={() => onEdit({ ...detail })}>
                <IconifyIcon icon="solar:pen-2-linear" className="align-middle fs-16 me-1" />
                {t("cx.drawer.edit")}
              </Button>
            </div>

            <section>
              <div className="row g-2">
                <div className="col-6"><div className="border rounded p-2 h-100"><div className="text-muted fs-12">{t("med.co.colCountry")}</div><div className="fw-medium">{detail.country ?? t("common.none")}</div></div></div>
                <div className="col-6"><div className="border rounded p-2 h-100"><div className="text-muted fs-12">{t("cx.drawer.contact")}</div><div className="fw-medium text-break">{detail.contact ?? t("common.none")}</div></div></div>
              </div>
              {detail.notes ? (
                <div className="mt-2">
                  <div className="text-muted fs-12">{t("cx.drawer.notes")}</div>
                  <div className="text-break" style={{ whiteSpace: "pre-wrap" }}>{detail.notes}</div>
                </div>
              ) : null}
              <div className="text-muted fs-12 mt-2">{t("ent.created")} {date(detail.createdAt)} · {t("ent.updated")} {date(detail.updatedAt)}</div>
            </section>

            {detail.byType.length > 0 || detail.byCategory.length > 0 ? (
              <section>
                {detail.byType.length > 0 ? (
                  <>
                    <h6 className="text-muted text-uppercase fs-12 mb-2">{t("cx.drawer.byType")}</h6>
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      {detail.byType.map((r) => (
                        <span key={r.value} className="badge bg-light text-dark border fw-normal fs-12">{typeLabel(r.value)} · {n(r.count)}</span>
                      ))}
                    </div>
                  </>
                ) : null}
                {detail.byCategory.length > 0 ? (
                  <>
                    <h6 className="text-muted text-uppercase fs-12 mb-2">{t("cx.drawer.byCategory")}</h6>
                    {detail.byCategory.map((r) => {
                      const k = categoryKey(r.value);
                      const pct = detail.medicineCount ? Math.round((r.count / detail.medicineCount) * 100) : 0;
                      return (
                        <div key={r.value} className="mb-2">
                          <div className="d-flex justify-content-between fs-13"><span>{k ? t(k) : r.value}</span><span className="text-muted">{n(r.count)}</span></div>
                          <div className="progress" style={{ height: 5 }}><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })}
                  </>
                ) : null}
              </section>
            ) : null}

            <section>
              <h6 className="text-muted text-uppercase fs-12 mb-2">{t("cx.drawer.medicines")}</h6>
              {detail.medicines.length === 0 ? (
                <p className="text-muted mb-0">{t("cx.drawer.noMedicines")}</p>
              ) : (
                <>
                  <ul className="list-unstyled mb-2">
                    {detail.medicines.map((m) => (
                      <li key={m.id} className="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom">
                        <div className="min-w-0">
                          <Link href={`/admin/medicines/${m.id}`} className="fw-medium text-reset text-break">{m.displayName || m.brandName}</Link>
                          <div className="text-muted fs-12">
                            {m.generic?.name ?? t("common.none")}
                            {m.categoryCode && categoryKey(m.categoryCode) ? ` · ${t(categoryKey(m.categoryCode)!)}` : ""}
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
                    <div className="text-muted fs-12">{t("cx.drawer.moreMedicines", { shown: n(detail.medicines.length), total: n(detail.medicineCount) })}</div>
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
