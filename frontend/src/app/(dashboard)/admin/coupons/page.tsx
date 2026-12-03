import type { Metadata } from "next";
import { AdminCouponsView } from "@/components/admin/AdminCouponsView";

export const metadata: Metadata = {
  title: "Coupons & Promotions | Admin | Verdant Learning",
  description: "Create and manage promotional discount codes and redemption limits.",
};

export default function AdminCouponsPage() {
  return <AdminCouponsView />;
}

