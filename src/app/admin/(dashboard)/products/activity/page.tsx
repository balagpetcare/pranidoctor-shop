import type { Metadata } from "next";

import { ProductActivityView } from "@/components/products/ProductActivityView";

export const metadata: Metadata = { title: "Activity log" };

export default function ProductActivityPage() {
  return <ProductActivityView />;
}
