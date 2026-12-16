"use client";

import { Card, CardBody, CardHeader, CardTitle } from "react-bootstrap";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { REF_STATUS_BADGE, refStatusKey, SECTION_ORDER, sectionKey } from "@/lib/medicines/labels";
import type { RefComponent, RefStatus } from "@/lib/medicines/types";

export function RefPanel({
  status,
  components,
  fetchedAt,
}: Readonly<{ status: RefStatus; components: RefComponent[] | null; fetchedAt: string | null }>) {
  const { t, date } = useI18n();
  const variant = REF_STATUS_BADGE[status];
  return (
    <Card>
      <CardHeader className="d-flex align-items-center justify-content-between gap-2">
        <div>
          <CardTitle as="h5" className="mb-1">{t("ref.title")}</CardTitle>
          <p className="text-muted fs-13 mb-0">{fetchedAt ? t("ref.fetched", { date: date(fetchedAt) }) : t("ref.fetchedNoDate")}</p>
        </div>
        <span className={`badge badge-soft-${variant} text-${variant}`}>{t(refStatusKey(status))}</span>
      </CardHeader>
      <CardBody>
        <div className="alert alert-info d-flex align-items-start gap-2 mb-3" role="note">
          <IconifyIcon icon="solar:info-circle-bold" className="fs-20 flex-shrink-0 mt-1" />
          <span>{t("ref.disclaimer")}</span>
        </div>

        {!components || components.length === 0 ? (
          <p className="text-muted mb-0">{status === "PENDING" ? t("ref.pending") : t("ref.notFound")}</p>
        ) : (
          components.map((c) => {
            const present = SECTION_ORDER.filter((k) => Boolean(c[k]));
            return (
              <div key={c.name} className="border rounded mb-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom px-3 py-2">
                  <span className="fw-semibold text-capitalize">{c.name}</span>
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="fs-13 fw-medium">
                      {t("common.sourceLabel")} <IconifyIcon icon="solar:square-arrow-right-up-linear" className="align-text-bottom" />
                    </a>
                  ) : (
                    <span className="badge badge-soft-secondary text-secondary">{t("ref.notFoundBadge")}</span>
                  )}
                </div>
                {present.length ? (
                  present.map((k) => (
                    <details key={k} open={k === "boxedWarning"} className="px-3 py-2 border-bottom">
                      <summary className="fw-medium user-select-none" style={{ cursor: "pointer" }}>{t(sectionKey(k))}</summary>
                      <p lang="en" className="mt-2 mb-0 text-body-secondary" style={{ maxHeight: 288, overflowY: "auto", whiteSpace: "pre-line", wordBreak: "break-word" }}>
                        {c[k]}
                      </p>
                    </details>
                  ))
                ) : c.url ? null : (
                  <p className="px-3 py-3 mb-0 text-muted">{t("ref.componentNone")}</p>
                )}
              </div>
            );
          })
        )}
      </CardBody>
    </Card>
  );
}
