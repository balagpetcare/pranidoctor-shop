import type { Metadata } from "next";

import { ProductAnalyticsView } from "@/components/products/ProductAnalyticsView";

export const metadata: Metadata = { title: "Products overview" };

export default function ProductAnalyticsPage() {
  return <ProductAnalyticsView />;
}
