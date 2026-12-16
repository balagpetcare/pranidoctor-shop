"use client";

import { useEffect } from "react";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useLayoutContext } from "@/context/useLayoutContext";
import useViewPort from "@/hooks/useViewPort";

export default function HoverMenuToggle() {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize },
  } = useLayoutContext();
  const { width } = useViewPort();

  useEffect(() => {
    if (width <= 1140 && size !== "hidden") changeMenuSize("hidden");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const handleHoverMenu = () => changeMenuSize(size === "sm-hover" ? "sm-hover-active" : "sm-hover");

  return (
    <button type="button" onClick={handleHoverMenu} className="button-sm-hover" aria-label="Show Full Sidebar">
      <IconifyIcon height={22} width={22} icon="solar:double-alt-arrow-right-bold-duotone" className="button-sm-hover-icon" />
    </button>
  );
}
