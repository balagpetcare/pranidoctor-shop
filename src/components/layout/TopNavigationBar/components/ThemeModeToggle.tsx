"use client";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useLayoutContext } from "@/context/useLayoutContext";
import { useI18n } from "@/i18n/I18nProvider";

export default function ThemeModeToggle() {
  const { theme, changeTheme } = useLayoutContext();
  const { t } = useI18n();
  const isDark = theme === "dark";
  return (
    <div className="topbar-item">
      <button
        type="button"
        onClick={() => changeTheme(isDark ? "light" : "dark")}
        className="topbar-button"
        id="light-dark-mode"
        aria-label={t("topbar.toggleTheme")}
      >
        {isDark ? (
          <IconifyIcon icon="solar:sun-bold-duotone" className="fs-24 align-middle" />
        ) : (
          <IconifyIcon icon="solar:moon-bold-duotone" className="fs-24 align-middle" />
        )}
      </button>
    </div>
  );
}
