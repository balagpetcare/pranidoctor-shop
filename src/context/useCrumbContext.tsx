"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

type CrumbContextType = { labels: Record<string, string>; setLabel: (id: string, text: string | null) => void };

const CrumbContext = createContext<CrumbContextType | undefined>(undefined);

/** Holds the readable names of dynamic path segments (a product's name instead of its id). */
export function CrumbProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  // setLabel must keep one identity for the provider's whole life: CrumbLabel lists it as an effect
  // dependency, so a new function after every label change would re-run the effect and loop forever.
  const setLabel = useCallback((id: string, text: string | null) => {
    setLabels((prev) => {
      if (text === null) {
        if (!(id in prev)) return prev;
        const { [id]: _removed, ...rest } = prev;
        return rest;
      }
      return prev[id] === text ? prev : { ...prev, [id]: text };
    });
  }, []);
  const value = useMemo<CrumbContextType>(() => ({ labels, setLabel }), [labels, setLabel]);
  return <CrumbContext.Provider value={value}>{children}</CrumbContext.Provider>;
}

export function useCrumbs(): CrumbContextType {
  const context = use(CrumbContext);
  if (context === undefined) throw new Error("useCrumbs must be used within a CrumbProvider");
  return context;
}

/** Render on a detail page to give its path segment a readable name in the breadcrumb. */
export function CrumbLabel({ id, text }: Readonly<{ id: string | undefined; text: string | null | undefined }>) {
  const { setLabel } = useCrumbs();
  useEffect(() => {
    if (!id || !text) return;
    setLabel(id, text);
    return () => setLabel(id, null);
  }, [id, text, setLabel]);
  return null;
}
