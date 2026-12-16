import type { Metadata } from "next";
import { Suspense } from "react";

import { GenericsView } from "@/components/medicines/GenericsView";

export const metadata: Metadata = { title: "Generics" };

export default function GenericsPage() {
  return (
    <Suspense fallback={null}>
      <GenericsView />
    </Suspense>
  );
}
