"use client";

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

export default function useViewPort() {
  const width = useSyncExternalStore(subscribe, () => window.innerWidth, () => 1440);
  return { width };
}
