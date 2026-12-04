import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import { ORDER_STATUS_FA, statusLabel } from "../orders.ts";
import { bad, ok, trimStr, MAX_PAGE_SIZE, type Result } from "./values.ts";

export type AdminOrder = {
  id: string;
  code: string;
  userId: string | null;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  note: string;
  shippingMethod: string;
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  statusLabel: string;
  createdAt: number;
  itemCount: number;
};

export type AdminOrderItem = { id: string; productId: string; name: string; price: number; qty: number };

type OrderRow = Omit<AdminOrder, "statusLabel">;

const SELECT = `SELECT o.id, o.code, o.user_id AS userId, o.customer_name AS customerName, o.phone, o.email,
       o.address, o.city, o.postal_code AS postalCode, o.note, o.shipping_method AS shippingMethod,
       o.subtotal, o.shipping, o.total, o.status, o.created_at AS createdAt,
       (SELECT COALESCE(SUM(i.qty), 0) FROM order_items i WHERE i.order_id = o.id) AS itemCount
  FROM orders o`;

function plain(row: OrderRow): AdminOrder {
  return { ...row, statusLabel: statusLabel(row.status) };
}

export type OrderQuery = { q?: string; status?: string; limit?: number; offset?: number };

export function listAdminOrders(
  db: DatabaseSync,
  query: OrderQuery = {},
): {
  items: AdminOrder[];
  total: number;
  limit: number;
  offset: number;
  counts: Record<string, number>;
} {
  const where: string[] = [];
  const params: unknown[] = [];

  const q = (query.q ?? "").trim().replace(/[%_]/g, "");
  if (q.length > 0) {
    const like = `%${q}%`;
    where.push("(o.code LIKE ? OR o.phone LIKE ? OR o.customer_name LIKE ? OR o.email LIKE ?)");
    params.push(like, like, like, like);
  }
  if (query.status && query.status in ORDER_STATUS_FA) {
    where.push("o.status = ?");
    params.push(query.status);
  }

  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(query.limit ?? 20)));
  const offset = Math.max(0, Math.trunc(query.offset ?? 0));
  const total = one<{ c: number }>(db, `SELECT COUNT(*) AS c FROM orders o ${clause}`, ...params)?.c ?? 0;
  const rows = all<OrderRow>(
    db,
    `${SELECT} ${clause} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );

  const counts: Record<string, number> = {};
  for (const key of Object.keys(ORDER_STATUS_FA)) counts[key] = 0;
  for (const row of all<{ status: string; c: number }>(db, "SELECT status, COUNT(*) AS c FROM orders GROUP BY status")) {
    counts[row.status] = row.c;
  }

  return { items: rows.map(plain), total, limit, offset, counts };
}

export function getAdminOrder(
  db: DatabaseSync,
  idOrCode: string,
): { order: AdminOrder; items: AdminOrderItem[] } | null {
  const row = one<OrderRow>(db, `${SELECT} WHERE o.id = ? OR o.code = ?`, idOrCode, idOrCode);
  if (!row) return null;
  const items = all<AdminOrderItem>(
    db,
    "SELECT id, product_id AS productId, name, price, qty FROM order_items WHERE order_id = ? ORDER BY rowid",
    row.id,
  );
  return { order: plain(row), items };
}

export function setAdminOrderStatus(
  db: DatabaseSync,
  idOrCode: string,
  status: unknown,
): Result<AdminOrder> {
  const next = trimStr(status);
  if (!(next in ORDER_STATUS_FA)) {
    return bad<AdminOrder>(`وضعیت باید یکی از این‌ها باشد: ${Object.keys(ORDER_STATUS_FA).join(", ")}`);
  }

  const row = one<{ id: string; status: string }>(
    db,
    "SELECT id, status FROM orders WHERE id = ? OR code = ?",
    idOrCode,
    idOrCode,
  );
  if (!row) return bad<AdminOrder>("سفارش پیدا نشد.");
  if (row.status === next) {
    const same = getAdminOrder(db, row.id);
    return same ? ok(same.order) : bad<AdminOrder>("سفارش پیدا نشد.");
  }

  run(db, "UPDATE orders SET status = ? WHERE id = ?", next, row.id);
  const updated = getAdminOrder(db, row.id);
  return updated ? ok(updated.order) : bad<AdminOrder>("تغییر وضعیت انجام نشد.");
}
