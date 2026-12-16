import type { MenuItemType } from "@/types/menu";

/**
 * Shop admin = catalogue only (orders, sales, purchases and stock live in the separate ops app).
 * Pages that are not built yet stay visible but disabled with a "Soon" badge, so nobody lands on a 404.
 */
export const MENU_ITEMS: MenuItemType[] = [
  { key: "medicine-title", label: "nav.secMedicines", isTitle: true },
  {
    key: "medicines",
    label: "nav.medicines",
    icon: "solar:medical-kit-bold-duotone",
    children: [
      { key: "medicines-all", label: "nav.medAll", url: "/admin/medicines", parentKey: "medicines" },
      { key: "medicines-add", label: "nav.medAdd", url: "/admin/medicines/new", parentKey: "medicines" },
    ],
  },
  { key: "medicine-generics", label: "nav.medGenerics", icon: "solar:test-tube-bold-duotone", url: "/admin/medicines/generics" },
  { key: "medicine-companies", label: "nav.medCompanies", icon: "solar:buildings-2-bold-duotone", url: "/admin/medicines/companies" },
  { key: "product-title", label: "nav.secProducts", isTitle: true },
  {
    key: "products",
    label: "nav.products",
    icon: "solar:box-bold-duotone",
    children: [
      { key: "products-overview", label: "nav.productsOverview", url: "/admin/products/analytics", parentKey: "products" },
      { key: "products-all", label: "nav.allProducts", url: "/admin/products", parentKey: "products" },
      { key: "products-add", label: "nav.addProduct", url: "/admin/products/new", parentKey: "products" },
      { key: "products-attention", label: "nav.attention", url: "/admin/products/attention", parentKey: "products" },
      { key: "products-import", label: "nav.dataImport", url: "/admin/products/import", parentKey: "products" },
      { key: "products-activity", label: "nav.activity", url: "/admin/products/activity", parentKey: "products" },
    ],
  },
  {
    key: "categories",
    label: "nav.categories",
    icon: "solar:clipboard-list-bold-duotone",
    children: [
      { key: "categories-all", label: "nav.allCategories", url: "/admin/products/categories", parentKey: "categories" },
      { key: "categories-add", label: "nav.addCategory", url: "/admin/products/categories/new", parentKey: "categories" },
    ],
  },
  {
    key: "brands",
    label: "nav.brands",
    icon: "solar:tag-bold-duotone",
    children: [
      { key: "brands-all", label: "nav.allBrands", url: "/admin/products/brands", parentKey: "brands" },
      { key: "brands-add", label: "nav.addBrand", url: "/admin/products/brands/new", parentKey: "brands" },
    ],
  },
  { key: "analysis-title", label: "nav.secAnalysis", isTitle: true },
  {
    key: "compare",
    label: "nav.compare",
    icon: "solar:chart-2-bold-duotone",
    url: "/admin/compare",
    isDisabled: true,
    badge: { variant: "warning", text: "nav.soon" },
  },
];
