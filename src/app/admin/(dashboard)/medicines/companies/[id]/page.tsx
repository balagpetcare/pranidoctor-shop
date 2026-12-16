import type { Metadata } from "next";
import { Suspense } from "react";

import { CompanyDetailView } from "@/components/medicines/CompanyDetailView";

export const metadata: Metadata = { title: "Company details" };

export default function CompanyDetailPage() {
  return (
    <Suspense fallback={null}>
      <CompanyDetailView />
    </Suspense>
  );
}
