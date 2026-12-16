import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductListView } from "@/components/products/ProductListView";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductListView />
    </Suspense>
  );
}
