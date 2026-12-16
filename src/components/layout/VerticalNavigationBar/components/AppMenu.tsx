"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useMemo, useState, type MouseEvent } from "react";
import { Collapse } from "react-bootstrap";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { findAllParent, findMenuItem, getMenuItemFromURL } from "@/helpers/Manu";
import { useI18n } from "@/i18n/I18nProvider";
import type { MenuItemType, SubMenus } from "@/types/menu";

const MenuItemWithChildren = ({ item, className, linkClassName, subMenuClassName, activeMenuItems, toggleMenu }: SubMenus) => {
  const { t } = useI18n();
  const [open, setOpen] = useState<boolean>(activeMenuItems!.includes(item.key));
  const [seen, setSeen] = useState(activeMenuItems);
  if (seen !== activeMenuItems) {
    setSeen(activeMenuItems);
    setOpen(activeMenuItems!.includes(item.key));
  }

  const toggleMenuItem = (e: MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const status = !open;
    setOpen(status);
    if (toggleMenu) toggleMenu(item, status);
  };

  const getActiveClass = (child: MenuItemType) => (activeMenuItems?.includes(child.key) ? "active" : "");

  return (
    <li className={className}>
      <div onClick={toggleMenuItem} aria-expanded={open} role="button" className={clsx(linkClassName)}>
        {item.icon && (
          <span className="nav-icon">
            <IconifyIcon icon={item.icon} />
          </span>
        )}
        <span className="nav-text">{t(item.label)}</span>
        {!item.badge ? (
          <IconifyIcon icon="bx:chevron-down" className="menu-arrow ms-auto" />
        ) : (
          <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{t(item.badge.text)}</span>
        )}
      </div>
      <Collapse in={open}>
        <div>
          <ul className={clsx(subMenuClassName)}>
            {(item.children || []).map((child, idx) => (
              <Fragment key={child.key + idx}>
                {child.children ? (
                  <MenuItemWithChildren
                    item={child}
                    linkClassName={clsx("nav-link", getActiveClass(child))}
                    activeMenuItems={activeMenuItems}
                    className="sub-nav-item"
                    subMenuClassName="nav sub-navbar-nav"
                    toggleMenu={toggleMenu}
                  />
                ) : (
                  <MenuItem item={child} className="sub-nav-item" linkClassName={clsx("sub-nav-link", getActiveClass(child))} />
                )}
              </Fragment>
            ))}
          </ul>
        </div>
      </Collapse>
    </li>
  );
};

const MenuItem = ({ item, className, linkClassName }: SubMenus) => (
  <li className={className}>
    <MenuItemLink item={item} className={linkClassName} />
  </li>
);

const MenuItemLink = ({ item, className }: SubMenus) => {
  const { t } = useI18n();
  return (
    <Link
      href={item.url ?? ""}
      target={item.target}
      className={clsx(className, { disabled: item.isDisabled })}
      aria-disabled={item.isDisabled || undefined}
      tabIndex={item.isDisabled ? -1 : undefined}
    >
      {item.icon && (
        <span className="nav-icon">
          <IconifyIcon icon={item.icon} />
        </span>
      )}
      <span className="nav-text">{t(item.label)}</span>
      {item.badge && <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{t(item.badge.text)}</span>}
    </Link>
  );
};

export default function AppMenu({ menuItems }: Readonly<{ menuItems: Array<MenuItemType> }>) {
  const { t } = useI18n();
  const pathname = usePathname();

  // Open/active state follows the URL (derived while rendering) until the user toggles a group by hand.
  const fromUrl = useMemo(() => {
    const match = getMenuItemFromURL(menuItems, pathname ?? "");
    const found = match ? findMenuItem(menuItems, match.key) : null;
    return found ? [found.key, ...findAllParent(menuItems, found)] : [];
  }, [menuItems, pathname]);
  const [manual, setManual] = useState<{ path: string | null; keys: string[] } | null>(null);
  const activeMenuItems = manual && manual.path === pathname ? manual.keys : fromUrl;

  const toggleMenu = (menuItem: MenuItemType, show: boolean) => {
    if (show) setManual({ path: pathname, keys: [menuItem.key, ...findAllParent(menuItems, menuItem)] });
  };

  const getActiveClass = useCallback((item: MenuItemType) => (activeMenuItems.includes(item.key) ? "active" : ""), [activeMenuItems]);

  return (
    <ul className="navbar-nav" id="navbar-nav">
      {menuItems.map((item, idx) => (
        <Fragment key={item.key + idx}>
          {item.isTitle ? (
            <li className={clsx("menu-title", { "mt-2": idx != 0 })}>{t(item.label)}</li>
          ) : item.children ? (
            <MenuItemWithChildren
              item={item}
              toggleMenu={toggleMenu}
              className="nav-item"
              linkClassName={clsx("nav-link menu-arrow", getActiveClass(item))}
              subMenuClassName="nav sub-navbar-nav"
              activeMenuItems={activeMenuItems}
            />
          ) : (
            <MenuItem item={item} linkClassName={clsx("nav-link", getActiveClass(item))} className="nav-item" />
          )}
        </Fragment>
      ))}
    </ul>
  );
}
