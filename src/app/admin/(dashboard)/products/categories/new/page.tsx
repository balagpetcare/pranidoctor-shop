import type { Metadata } from "next";

import { CategoriesView } from "@/components/products/CategoriesView";

export const metadata: Metadata = { title: "Add category" };

export default function NewCategoryPage() {
  return <CategoriesView startNew />;
}
