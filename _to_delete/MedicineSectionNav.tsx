"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";

const ITEMS: Array<{ href: string; label: MessageKey }> = [
  { href: "/admin/medicines", label: "nav.medAll" },
  { href: "/admin/medicines/generics", label: "nav.medGenerics" },
  { href: "/admin/medicines/companies", label: "nav.medCompanies" },
];

/** Switches between the medicine list, generics and companies. */
export function MedicineSectionNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <nav aria-label={t("nav.medicines")} className="d-flex flex-wrap gap-2 mb-3">
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link key={item.href} href={item.href} className={`btn btn-sm ${active ? "btn-primary" : "btn-light"}`} aria-current={active ? "page" : undefined}>
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );
}
