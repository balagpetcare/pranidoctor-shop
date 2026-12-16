"use client";

import { useEffect } from "react";

import { useTitle } from "@/context/useTitleContext";
import type { MessageKey } from "@/i18n/messages";

/** Sets the big uppercase title in the top bar (Larkon's `PageTItle`), by translation key. */
export default function PageTitle({ titleKey }: Readonly<{ titleKey: MessageKey }>) {
  const { setTitleKey } = useTitle();
  useEffect(() => {
    setTitleKey(titleKey);
  }, [setTitleKey, titleKey]);
  return null;
}
