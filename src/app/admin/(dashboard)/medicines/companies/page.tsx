import type { Metadata } from "next";
import { Suspense } from "react";

import { CompaniesView } from "@/components/medicines/CompaniesView";

export const metadata: Metadata = { title: "Companies" };

export default function CompaniesPage() {
  return (
    <Suspense fallback={null}>
      <CompaniesView />
    </Suspense>
  );
}
