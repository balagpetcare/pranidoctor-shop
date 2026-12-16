import { MENU_ITEMS } from "@/assets/data/menu-items";
import type { MenuItemType } from "@/types/menu";

export const getMenuItems = (): MenuItemType[] => MENU_ITEMS;

export const findAllParent = (menuItems: MenuItemType[], menuItem: MenuItemType): string[] => {
  let parents: string[] = [];
  const parent = findMenuItem(menuItems, menuItem.parentKey);
  if (parent) {
    parents.push(parent.key);
    if (parent.parentKey) parents = [...parents, ...findAllParent(menuItems, parent)];
  }
  return parents;
};

/** Longest-prefix match so /admin/medicines/123 keeps "Medicines" active. */
export const getMenuItemFromURL = (items: MenuItemType[], url: string): MenuItemType | undefined => {
  let best: MenuItemType | undefined;
  const visit = (list: MenuItemType[]) => {
    for (const item of list) {
      if (item.url && !item.isDisabled && (url === item.url || url.startsWith(`${item.url}/`))) {
        if (!best || item.url.length > (best.url?.length ?? 0)) best = item;
      }
      if (item.children) visit(item.children);
    }
  };
  visit(items);
  return best;
};

export const findMenuItem = (menuItems: MenuItemType[] | undefined, key: MenuItemType["key"] | undefined): MenuItemType | null => {
  if (menuItems && key) {
    for (const item of menuItems) {
      if (item.key === key) return item;
      const found = findMenuItem(item.children, key);
      if (found) return found;
    }
  }
  return null;
};
