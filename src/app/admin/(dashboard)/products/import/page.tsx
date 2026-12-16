import type { Metadata } from "next";

import { ImportView } from "@/components/products/ImportView";

export const metadata: Metadata = { title: "Import products" };

export default function ProductImportPage() {
  return <ImportView />;
}
