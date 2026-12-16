import type { HTMLAttributeAnchorTarget } from "react";

import type { MessageKey } from "@/i18n/messages";

export type MenuItemType = {
  key: string;
  /** Translation key of the label. */
  label: MessageKey;
  isTitle?: boolean;
  icon?: string;
  url?: string;
  badge?: { variant: string; text: MessageKey };
  parentKey?: string;
  target?: HTMLAttributeAnchorTarget;
  isDisabled?: boolean;
  children?: MenuItemType[];
};

export type SubMenus = {
  item: MenuItemType;
  linkClassName?: string;
  subMenuClassName?: string;
  activeMenuItems?: Array<string>;
  toggleMenu?: (item: MenuItemType, status: boolean) => void;
  className?: string;
};
