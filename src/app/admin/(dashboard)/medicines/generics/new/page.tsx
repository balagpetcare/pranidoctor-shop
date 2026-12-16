import type { Metadata } from "next";

import { GenericFormView } from "@/components/medicines/GenericFormView";

export const metadata: Metadata = { title: "New generic" };

export default function NewGenericPage() {
  return <GenericFormView mode="new" />;
}
