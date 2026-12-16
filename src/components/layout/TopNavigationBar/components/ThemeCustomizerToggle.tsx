"use client";

import { useState } from "react";

import ThemeCustomizer from "@/components/ThemeCustomizer";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useLayoutContext } from "@/context/useLayoutContext";
import { useI18n } from "@/i18n/I18nProvider";

export default function ThemeCustomizerToggle() {
  const {
    themeCustomizer: { open, toggle },
  } = useLayoutContext();
  const { t } = useI18n();
  const [hasOpenedOnce, setHasOpenedOnce] = useState(open);

  const toggleOffcanvas = () => {
    if (!hasOpenedOnce) setHasOpenedOnce(true);
    toggle();
  };

  return (
    <>
      <div className="topbar-item d-none d-md-flex">
        <button
          onClick={toggleOffcanvas}
          type="button"
          className="topbar-button"
          id="theme-settings-btn"
          aria-label={t("topbar.themeSettings")}
        >
          <IconifyIcon icon="solar:settings-bold-duotone" className="fs-24 align-middle" />
        </button>
      </div>
      {hasOpenedOnce && <ThemeCustomizer open={open} toggle={toggleOffcanvas} />}
    </>
  );
}
