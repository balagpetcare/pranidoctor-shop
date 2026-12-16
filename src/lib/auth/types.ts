export type ShopUserRole = "SUPER_ADMIN" | "ADMIN" | "SUPPORT" | "CUSTOMER" | "DOCTOR" | "AI_TECHNICIAN";

/** Resolved admin user from `GET /api/admin/auth/me` (same backend as the main admin). */
export type ShopSessionUser = {
  id: string;
  email: string;
  displayName: string | null;
  role: ShopUserRole;
};

export type ShopAuthStatus = "loading" | "authenticated" | "unauthenticated";
