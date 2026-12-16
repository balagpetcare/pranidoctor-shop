import type { Metadata } from "next";

import { GenericFormView } from "@/components/medicines/GenericFormView";

export const metadata: Metadata = { title: "Edit generic" };

export default function EditGenericPage() {
  return <GenericFormView mode="edit" />;
}
