export type OrderItem = {
  name: string;
  qty: number;
  price: number;
};

export type OrderStatus = "new" | "fulfilled" | "cancelled";

export type Order = {
  id: string;
  order_no: number;
  customer_name: string;
  customer_phone: string;
  location: string;
  note: string;
  items: OrderItem[];
  item_count: number;
  total_cedis: number;
  status: OrderStatus;
  created_at: string;
  payment_method?: string;
  payment_screenshot?: string | null;
};

export const ORDER_COLUMNS =
  "id,order_no,customer_name,customer_phone,location,note,items,item_count,total_cedis,status,created_at,payment_method,payment_screenshot";

export const PAY_NUMBER = "0508041316";
export const PAY_NAME = "ADRIAN POKU OBENG";

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
};
