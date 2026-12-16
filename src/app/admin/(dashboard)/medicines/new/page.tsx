import type { Metadata } from "next";

import { MedicineFormView } from "@/components/medicines/MedicineFormView";

export const metadata: Metadata = { title: "New medicine" };

export default function NewMedicinePage() {
  return <MedicineFormView mode="create" />;
}
