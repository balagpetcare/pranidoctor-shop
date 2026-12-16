"use client";

import { Button, Col, Offcanvas, OffcanvasBody, OffcanvasHeader, Row } from "react-bootstrap";

import SimplebarReactClient from "@/components/wrappers/SimplebarReactClient";
import { useLayoutContext } from "@/context/useLayoutContext";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type MessageKey } from "@/i18n/messages";
import type { MenuType, OffcanvasControlType, ThemeType } from "@/types/context";

const MODES: ThemeType[] = ["light", "dark"];
const modeKey = (m: ThemeType): MessageKey => (m === "light" ? "theme.light" : "theme.dark");

const ColorScheme = () => {
  const { theme, changeTheme } = useLayoutContext();
  const { t } = useI18n();
  return (
    <div>
      <h5 className="mb-3 font-16 fw-semibold">{t("theme.colorScheme")}</h5>
      {MODES.map((mode) => (
        <div key={mode} className="form-check mb-2">
          <input className="form-check-input" type="radio" name="data-bs-theme" id={`layout-color-${mode}`} onChange={() => changeTheme(mode)} checked={theme === mode} />
          <label className="form-check-label" htmlFor={`layout-color-${mode}`}>{t(modeKey(mode))}</label>
        </div>
      ))}
    </div>
  );
};

const TopbarTheme = () => {
  const { topbarTheme, changeTopbarTheme } = useLayoutContext();
  const { t } = useI18n();
  return (
    <div>
      <h5 className="my-3 font-16 fw-semibold">{t("theme.topbarColor")}</h5>
      {MODES.map((mode) => (
        <div key={mode} className="form-check mb-2">
          <input className="form-check-input" type="radio" name="data-topbar-color" id={`topbar-color-${mode}`} onChange={() => changeTopbarTheme(mode)} checked={topbarTheme === mode} />
          <label className="form-check-label" htmlFor={`topbar-color-${mode}`}>{t(modeKey(mode))}</label>
        </div>
      ))}
    </div>
  );
};

const MenuTheme = () => {
  const {
    menu: { theme },
    changeMenu: { theme: changeMenuTheme },
  } = useLayoutContext();
  const { t } = useI18n();
  return (
    <div>
      <h5 className="my-3 font-16 fw-semibold">{t("theme.menuColor")}</h5>
      {MODES.map((mode) => (
        <div key={mode} className="form-check mb-2">
          <input className="form-check-input" type="radio" name="data-menu-color" id={`leftbar-color-${mode}`} onChange={() => changeMenuTheme(mode)} checked={theme === mode} />
          <label className="form-check-label" htmlFor={`leftbar-color-${mode}`}>{t(modeKey(mode))}</label>
        </div>
      ))}
    </div>
  );
};

const SIZES: MenuType["size"][] = ["default", "condensed", "hidden", "sm-hover-active", "sm-hover"];

const SidebarSize = () => {
  const {
    menu: { size: menuSize },
    changeMenu: { size: changeMenuSize },
  } = useLayoutContext();
  const { t } = useI18n();
  return (
    <div>
      <h5 className="my-3 font-16 fw-semibold">{t("theme.sidebarSize")}</h5>
      {SIZES.map((size) => (
        <div key={size} className="form-check mb-2">
          <input className="form-check-input" type="radio" name="data-menu-size" id={`leftbar-size-${size}`} onChange={() => changeMenuSize(size)} checked={menuSize === size} />
          <label className="form-check-label" htmlFor={`leftbar-size-${size}`}>{t(`theme.size.${size}` as MessageKey)}</label>
        </div>
      ))}
    </div>
  );
};

const LanguageChoice = () => {
  const { lang, setLang, t } = useI18n();
  return (
    <div>
      <h5 className="my-3 font-16 fw-semibold">{t("theme.language")}</h5>
      {LANGUAGES.map((l) => (
        <div key={l.code} className="form-check mb-2">
          <input className="form-check-input" type="radio" name="data-language" id={`language-${l.code}`} onChange={() => setLang(l.code)} checked={lang === l.code} />
          <label className="form-check-label" htmlFor={`language-${l.code}`}>{l.label}</label>
        </div>
      ))}
    </div>
  );
};

export default function ThemeCustomizer({ open, toggle }: OffcanvasControlType) {
  const { resetSettings, theme } = useLayoutContext();
  const { t, setLang } = useI18n();

  return (
    <div>
      <Offcanvas placement="end" show={open} onHide={toggle} className="border-0" tabIndex={-1}>
        <OffcanvasHeader closeVariant="white" closeButton className="d-flex align-items-center bg-primary p-3">
          <h5 className="text-white m-0">{t("theme.title")}</h5>
        </OffcanvasHeader>
        <OffcanvasBody className="p-0">
          <SimplebarReactClient className="h-100">
            <div className="p-3 settings-bar">
              <ColorScheme />
              {theme === "light" && <TopbarTheme />}
              {theme === "light" && <MenuTheme />}
              <SidebarSize />
              <LanguageChoice />
            </div>
          </SimplebarReactClient>
        </OffcanvasBody>
        <div className="offcanvas-footer border-top p-3 text-center">
          <Row>
            <Col>
              <Button
                variant="danger"
                onClick={() => {
                  resetSettings();
                  setLang("en");
                }}
                className="w-100"
              >
                {t("theme.reset")}
              </Button>
            </Col>
          </Row>
        </div>
      </Offcanvas>
    </div>
  );
}
