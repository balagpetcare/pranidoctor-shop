import type { Metadata } from "next";

import { ProductDetailView } from "@/components/products/ProductDetailView";

export const metadata: Metadata = { title: "Product details" };

export default function ProductDetailPage() {
  return <ProductDetailView />;
}
