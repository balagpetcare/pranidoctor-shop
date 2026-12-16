import type { Metadata } from "next";

import { BrandsView } from "@/components/products/BrandsView";

export const metadata: Metadata = { title: "Brands" };

export default function BrandsPage() {
  return <BrandsView />;
}
