"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";

/** Larkon's top-bar search, wired to the medicine list's `q` filter. */
export default function SearchBox() {
  const { t } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      className="app-search d-none d-md-block ms-2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(v ? `/admin/medicines?q=${encodeURIComponent(v)}` : "/admin/medicines");
      }}
    >
      <div className="position-relative">
        <input type="search" className="form-control" placeholder={t("topbar.search")} autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        <IconifyIcon icon="solar:magnifer-linear" className="search-widget-icon" />
      </div>
    </form>
  );
}
