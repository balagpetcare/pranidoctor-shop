"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useLayoutContext } from "@/context/useLayoutContext";

export default function LeftSideBarToggle() {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize },
    toggleBackdrop,
  } = useLayoutContext();
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  const handleMenuSize = () => {
    if (size === "hidden") toggleBackdrop();
    if (size === "condensed") changeMenuSize("default");
    else if (size === "default" || size === "sm-hover" || size === "sm-hover-active") changeMenuSize("condensed");
  };

  useEffect(() => {
    if (isFirstRender.current) isFirstRender.current = false;
    else if (size === "hidden") toggleBackdrop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div className="topbar-item">
      <button type="button" onClick={handleMenuSize} className="button-toggle-menu me-2" aria-label="Toggle sidebar">
        <IconifyIcon icon="solar:hamburger-menu-broken" className="fs-24 align-middle" />
      </button>
    </div>
  );
}
