import type { Metadata } from "next";

import { MedicineFormView } from "@/components/medicines/MedicineFormView";

export const metadata: Metadata = { title: "Edit medicine" };

export default function EditMedicinePage() {
  return <MedicineFormView mode="edit" />;
}
