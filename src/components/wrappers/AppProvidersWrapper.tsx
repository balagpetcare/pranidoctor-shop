"use client";

import dynamic from "next/dynamic";
import { ToastContainer } from "react-toastify";

import { I18nProvider } from "@/i18n/I18nProvider";
import type { ChildrenType } from "@/types/component-props";

// Layout settings live in localStorage, so (like Larkon) the provider renders on the client only.
const LayoutProvider = dynamic(() => import("@/context/useLayoutContext").then((m) => m.LayoutProvider), { ssr: false });

export default function AppProvidersWrapper({ children }: ChildrenType) {
  return (
    <I18nProvider>
      <LayoutProvider>
        {children}
        <ToastContainer theme="colored" position="top-right" autoClose={3500} />
      </LayoutProvider>
    </I18nProvider>
  );
}
