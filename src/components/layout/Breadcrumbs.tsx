"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useCrumbs } from "@/context/useCrumbContext";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";

/** Fixed pages. Any other segment is a record id (named through CrumbLabel) or "edit". */
const STATIC: Record<string, MessageKey> = {
  "/admin/medicines": "nav.medicines",
  "/admin/medicines/new": "nav.medAdd",
  "/admin/medicines/generics": "nav.medGenerics",
  "/admin/medicines/generics/new": "gp.new",
  "/admin/medicines/companies": "nav.medCompanies",
  "/admin/medicines/companies/new": "cp.new",
  "/admin/products": "nav.products",
  "/admin/products/new": "nav.addProduct",
  "/admin/products/analytics": "nav.productsOverview",
  "/admin/products/attention": "nav.attention",
  "/admin/products/activity": "nav.activity",
  "/admin/products/import": "nav.dataImport",
  "/admin/products/categories": "nav.categories",
  "/admin/products/categories/new": "nav.addCategory",
  "/admin/products/brands": "nav.brands",
  "/admin/products/brands/new": "nav.addBrand",
  "/admin/compare": "nav.compare",
};

/** Home › section › page › record, built from the URL, on every admin page. */
export default function Breadcrumbs() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { labels } = useCrumbs();
  const segs = pathname.split("/").filter(Boolean);
  if (segs.length < 2) return null;

  const crumbs: Array<{ href: string; label: string }> = [];
  let acc = "";
  segs.forEach((seg, i) => {
    acc += `/${seg}`;
    if (i === 0) return;
    const key = STATIC[acc];
    const label = key ? t(key) : seg === "edit" ? t("crumb.edit") : (labels[seg] ?? t("crumb.details"));
    crumbs.push({ href: acc, label });
  });

  return (
    <nav aria-label={t("crumb.aria")} className="mb-3">
      <ol className="breadcrumb mb-0 fs-13 flex-wrap">
        <li className="breadcrumb-item">
          <Link href="/admin" className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:home-2-linear" className="fs-15" />
            {t("crumb.home")}
          </Link>
        </li>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.href} className={`breadcrumb-item${last ? " active" : ""}`} aria-current={last ? "page" : undefined}>
              {last ? (
                <span className="d-inline-block text-truncate align-bottom" style={{ maxWidth: 320 }} title={c.label}>{c.label}</span>
              ) : (
                <Link href={c.href} className="d-inline-block text-truncate align-bottom" style={{ maxWidth: 240 }} title={c.label}>{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
