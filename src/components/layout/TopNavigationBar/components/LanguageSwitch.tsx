"use client";

import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from "react-bootstrap";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES } from "@/i18n/messages";

export default function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  return (
    <Dropdown className="topbar-item topbar-lang">
      <DropdownToggle as="button" type="button" className="topbar-button content-none" id="page-header-language-dropdown" aria-label={t("topbar.language")}>
        <span className="d-flex align-items-center gap-1">
          <IconifyIcon icon="solar:global-bold-duotone" className="fs-22 align-middle" />
          <span className="lang-code">{current.short}</span>
        </span>
      </DropdownToggle>
      <DropdownMenu className="dropdown-menu-end">
        {LANGUAGES.map((l) => (
          <DropdownItem key={l.code} as="button" type="button" active={l.code === lang} onClick={() => setLang(l.code)}>
            <span className="align-middle">{l.label}</span>
          </DropdownItem>
        ))}
      </DropdownMenu>
    </Dropdown>
  );
}
