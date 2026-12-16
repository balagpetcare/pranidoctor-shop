"use client";

import Image from "next/image";
import { Dropdown, DropdownHeader, DropdownItem, DropdownMenu, DropdownToggle } from "react-bootstrap";

import avatar1 from "@/assets/images/avatar-1.jpg";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { useShopAuth } from "@/lib/auth/ShopAuthProvider";

export default function ProfileDropdown() {
  const { t } = useI18n();
  const { user, logout } = useShopAuth();
  return (
    <Dropdown className="topbar-item">
      <DropdownToggle as="a" type="button" className="topbar-button content-none" id="page-header-user-dropdown">
        <span className="d-flex align-items-center">
          <Image className="rounded-circle" width={32} height={32} src={avatar1} alt="avatar" />
        </span>
      </DropdownToggle>
      <DropdownMenu className="dropdown-menu-end">
        <DropdownHeader as="h6" className="dropdown-header">
          {t("topbar.welcome", { name: user?.displayName ?? user?.email ?? "" })}
        </DropdownHeader>
        {user?.role ? <div className="px-3 pb-2 text-muted fs-13">{t("topbar.role", { role: user.role })}</div> : null}
        <div className="dropdown-divider my-1" />
        <DropdownItem as="button" type="button" className="text-danger" onClick={() => void logout()}>
          <IconifyIcon icon="bx:log-out" className="fs-18 align-middle me-1" />
          <span className="align-middle">{t("topbar.logout")}</span>
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
