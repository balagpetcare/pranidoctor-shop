"use client";

import { createContext, use, useState, type ReactNode } from "react";

import type { MessageKey } from "@/i18n/messages";

type TitleContextType = { titleKey: MessageKey | null; setTitleKey: (k: MessageKey | null) => void };

const TitleContext = createContext<TitleContextType | undefined>(undefined);

export function TitleProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [titleKey, setTitleKey] = useState<MessageKey | null>(null);
  return <TitleContext.Provider value={{ titleKey, setTitleKey }}>{children}</TitleContext.Provider>;
}

export function useTitle(): TitleContextType {
  const context = use(TitleContext);
  if (context === undefined) throw new Error("useTitle must be used within a TitleProvider");
  return context;
}
