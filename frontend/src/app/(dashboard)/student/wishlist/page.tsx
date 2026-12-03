import type { Metadata } from "next";
import { StudentWishlistView } from "@/components/student/StudentWishlistView";

export const metadata: Metadata = {
  title: "Student Wishlist",
  description: "Manage your saved courses and move them to cart.",
};

export default function StudentWishlistPage() {
  return <StudentWishlistView />;
}

