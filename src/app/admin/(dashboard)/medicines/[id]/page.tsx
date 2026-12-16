import type { Metadata } from "next";

import { MedicineDetailView } from "@/components/medicines/MedicineDetailView";

export const metadata: Metadata = { title: "Medicine details" };

export default function MedicineDetailPage() {
  return <MedicineDetailView />;
}
