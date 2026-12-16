import type { Metadata } from "next";

import { BrandsView } from "@/components/products/BrandsView";

export const metadata: Metadata = { title: "Add brand" };

export default function NewBrandPage() {
  return <BrandsView startNew />;
}
