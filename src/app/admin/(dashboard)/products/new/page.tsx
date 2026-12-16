import type { Metadata } from "next";

import { ProductCreateView } from "@/components/products/ProductCreateView";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return <ProductCreateView />;
}
