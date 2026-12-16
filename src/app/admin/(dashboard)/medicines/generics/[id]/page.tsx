import type { Metadata } from "next";
import { Suspense } from "react";

import { GenericDetailView } from "@/components/medicines/GenericDetailView";

export const metadata: Metadata = { title: "Generic details" };

export default function GenericDetailPage() {
  return (
    <Suspense fallback={null}>
      <GenericDetailView />
    </Suspense>
  );
}
