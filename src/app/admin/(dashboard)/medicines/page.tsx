import type { Metadata } from "next";
import { Suspense } from "react";

import { MedicineListView } from "@/components/medicines/MedicineListView";

export const metadata: Metadata = { title: "Medicines" };

export default function MedicinesPage() {
  return (
    <Suspense fallback={null}>
      <MedicineListView />
    </Suspense>
  );
}
