import type { Metadata } from "next";

import { CategoriesView } from "@/components/products/CategoriesView";

export const metadata: Metadata = { title: "Product categories" };

export default function ProductCategoriesPage() {
  return <CategoriesView />;
}
