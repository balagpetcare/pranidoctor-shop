import AdminShell from "@/components/layout/AdminShell";

export default function AdminDashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminShell>{children}</AdminShell>;
}
