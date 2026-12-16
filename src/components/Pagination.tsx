"use client";

import clsx from "clsx";

import { useI18n } from "@/i18n/I18nProvider";

export const PAGE_SIZES = [30, 50, 100] as const;

/** First, last, current ±1 and the neighbours of the ends; gaps become an ellipsis. */
function pageWindow(current: number, last: number): Array<number | "gap"> {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  const pages = new Set<number>([1, last, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= last - 2) [last - 1, last - 2, last - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/** Larkon pagination (`pagination justify-content-end`) with a "showing x–y of z" line and a page-size select. */
export default function Pagination({
  page,
  pageSize,
  total,
  loading,
  onPage,
  onPageSize,
}: Readonly<{
  page: number;
  pageSize: number;
  total: number;
  loading?: boolean;
  onPage: (p: number) => void;
  onPageSize: (s: number) => void;
}>) {
  const { t, n } = useI18n();
  const last = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const go = (p: number, disabled: boolean) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (!disabled && !loading) onPage(p);
  };

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
      <div className="d-flex align-items-center gap-3">
        <span className="text-muted fs-14">{t("common.showing", { from: n(from), to: n(to), total: n(total) })}</span>
        <label className="d-flex align-items-center gap-2 text-muted fs-14 mb-0">
          {t("common.rowsPerPage")}
          <select className="form-select form-select-sm w-auto" value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{n(s)}</option>
            ))}
          </select>
        </label>
      </div>
      <nav aria-label="pagination">
        <ul className="pagination justify-content-end mb-0 flex-wrap">
          <li className={clsx("page-item", (page <= 1 || loading) && "disabled")}>
            <a className="page-link" href="#" onClick={go(page - 1, page <= 1)}>{t("common.previous")}</a>
          </li>
          {pageWindow(page, last).map((p, i) =>
            p === "gap" ? (
              <li key={`gap-${i}`} className="page-item disabled"><span className="page-link">…</span></li>
            ) : (
              <li key={p} className={clsx("page-item", p === page && "active")} aria-current={p === page ? "page" : undefined}>
                <a className="page-link" href="#" onClick={go(p, p === page)}>{n(p)}</a>
              </li>
            ),
          )}
          <li className={clsx("page-item", (page >= last || loading) && "disabled")}>
            <a className="page-link" href="#" onClick={go(page + 1, page >= last)}>{t("common.next")}</a>
          </li>
        </ul>
      </nav>
    </div>
  );
}
