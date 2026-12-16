import type { Metadata } from "next";

import { ProductAttentionView } from "@/components/products/ProductAttentionView";

export const metadata: Metadata = { title: "Attention center" };

export default function ProductAttentionPage() {
  return <ProductAttentionView />;
}
