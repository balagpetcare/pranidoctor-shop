"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";

import useLocalStorage from "@/hooks/useLocalStorage";
import { toggleDocumentAttribute } from "@/utils/layout";
import type { ChildrenType } from "@/types/component-props";
import type { LayoutOffcanvasStatesType, LayoutState, LayoutType, MenuType, ThemeType } from "@/types/context";

const ThemeContext = createContext<LayoutType | undefined>(undefined);

export const useLayoutContext = () => {
  const context = use(ThemeContext);
  if (!context) throw new Error("useLayoutContext can only be used within LayoutProvider");
  return context;
};

// Same defaults and storage shape as Larkon: light theme, light topbar, light menu, full sidebar.
const INIT_STATE: LayoutState = {
  theme: "light",
  topbarTheme: "light",
  menu: { theme: "light", size: "sm-hover-active" },
};

export const LayoutProvider = ({ children }: ChildrenType) => {
  const [settings, setSettings] = useLocalStorage<LayoutState>("__PD_SHOP_LAYOUT__", INIT_STATE);
  const [offcanvasStates, setOffcanvasStates] = useState<LayoutOffcanvasStatesType>({
    showThemeCustomizer: false,
    showBackdrop: false,
  });

  const updateSettings = (next: Partial<LayoutState>) => setSettings({ ...settings, ...next });
  const changeTheme = (theme: ThemeType) => updateSettings({ theme });
  const changeTopbarTheme = (topbarTheme: ThemeType) => updateSettings({ topbarTheme });
  const changeMenuTheme = (theme: MenuType["theme"]) => updateSettings({ menu: { ...settings.menu, theme } });
  const changeMenuSize = (size: MenuType["size"]) => updateSettings({ menu: { ...settings.menu, size } });

  const toggleThemeCustomizer = () =>
    setOffcanvasStates({ ...offcanvasStates, showThemeCustomizer: !offcanvasStates.showThemeCustomizer });

  const toggleBackdrop = useCallback(() => {
    const html = document.documentElement;
    if (offcanvasStates.showBackdrop) html.classList.remove("sidebar-enable");
    else html.classList.add("sidebar-enable");
    setOffcanvasStates((s) => ({ ...s, showBackdrop: !s.showBackdrop }));
  }, [offcanvasStates.showBackdrop]);

  useEffect(() => {
    toggleDocumentAttribute("data-bs-theme", settings.theme);
    toggleDocumentAttribute("data-topbar-color", settings.topbarTheme);
    toggleDocumentAttribute("data-menu-color", settings.menu.theme);
    toggleDocumentAttribute("data-menu-size", settings.menu.size);
    return () => {
      toggleDocumentAttribute("data-bs-theme", settings.theme, true);
      toggleDocumentAttribute("data-topbar-color", settings.topbarTheme, true);
      toggleDocumentAttribute("data-menu-color", settings.menu.theme, true);
      toggleDocumentAttribute("data-menu-size", settings.menu.size, true);
    };
  }, [settings]);

  const resetSettings = () => setSettings(INIT_STATE);

  return (
    <ThemeContext.Provider
      value={useMemo(
        () => ({
          ...settings,
          themeMode: settings.theme,
          changeTheme,
          changeTopbarTheme,
          changeMenu: { theme: changeMenuTheme, size: changeMenuSize },
          themeCustomizer: { open: offcanvasStates.showThemeCustomizer, toggle: toggleThemeCustomizer },
          toggleBackdrop,
          resetSettings,
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [settings, offcanvasStates],
      )}
    >
      {children}
      {offcanvasStates.showBackdrop && <div className="offcanvas-backdrop fade show" onClick={toggleBackdrop} />}
    </ThemeContext.Provider>
  );
};
