import type { Metadata } from "next";

import { CompanyFormView } from "@/components/medicines/CompanyFormView";

export const metadata: Metadata = { title: "New company" };

export default function NewCompanyPage() {
  return <CompanyFormView mode="new" />;
}
