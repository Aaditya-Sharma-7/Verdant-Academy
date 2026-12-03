export type PaymentStatus = "Paid" | "Pending" | "Refunded";
export type OrderStatus = "Completed" | "Processing" | "Refunded";

export interface OrderItem {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  price: number;
}

export interface Order {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  amount: number;
  paymentMethod: "Card Demo" | "UPI Demo" | "Net Banking Demo";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  date: string;
}

