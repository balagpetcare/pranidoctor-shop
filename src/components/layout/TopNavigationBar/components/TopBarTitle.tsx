"use client";

import { useTitle } from "@/context/useTitleContext";
import { useI18n } from "@/i18n/I18nProvider";

export default function TopBarTitle() {
  const { titleKey } = useTitle();
  const { t } = useI18n();
  return (
    <div className="topbar-item">
      <h4 className="fw-bold topbar-button pe-none text-uppercase mb-0">{titleKey ? t(titleKey) : t("app.name")}</h4>
    </div>
  );
}
