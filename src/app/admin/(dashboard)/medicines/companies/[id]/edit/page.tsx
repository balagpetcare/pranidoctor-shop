import type { Metadata } from "next";

import { CompanyFormView } from "@/components/medicines/CompanyFormView";

export const metadata: Metadata = { title: "Edit company" };

export default function EditCompanyPage() {
  return <CompanyFormView mode="edit" />;
}
