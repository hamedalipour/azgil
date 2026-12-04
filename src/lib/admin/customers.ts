import type { DatabaseSync } from "node:sqlite";
import { all, one, run } from "../db.ts";
import { statusLabel } from "../orders.ts";
import { bad, ok, trimStr, MAX_PAGE_SIZE, type Result } from "./values.ts";

export type AdminCustomer = {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  createdAt: number;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: number | null;
};

export type CustomerOrder = {
  id: string;
  code: string;
  total: number;
  status: string;
  statusLabel: string;
  createdAt: number;
};

/** سفارش‌های مهمان با شمارهٔ موبایل به مشتری وصل می‌شوند، پس هر دو شرط لازم است. */
const ORDER_MATCH = "(o.user_id = u.id OR (u.phone IS NOT NULL AND o.phone = u.phone))";

const SELECT = `SELECT u.id, u.email, u.phone, u.name, u.created_at AS createdAt,
       (SELECT COUNT(*) FROM orders o WHERE ${ORDER_MATCH}) AS ordersCount,
       (SELECT COALESCE(SUM(o.total), 0) FROM orders o WHERE ${ORDER_MATCH} AND o.status <> 'canceled') AS totalSpent,
       (SELECT MAX(o.created_at) FROM orders o WHERE ${ORDER_MATCH}) AS lastOrderAt
  FROM users u`;

export type CustomerQuery = { q?: string; limit?: number; offset?: number };

export function listAdminCustomers(
  db: DatabaseSync,
  query: CustomerQuery = {},
): { items: AdminCustomer[]; total: number; limit: number; offset: number } {
  const where: string[] = [];
  const params: unknown[] = [];

  const q = (query.q ?? "").trim().replace(/[%_]/g, "");
  if (q.length > 0) {
    const like = `%${q}%`;
    where.push("(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
    params.push(like, like, like);
  }

  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(query.limit ?? 20)));
  const offset = Math.max(0, Math.trunc(query.offset ?? 0));
  const total = one<{ c: number }>(db, `SELECT COUNT(*) AS c FROM users u ${clause}`, ...params)?.c ?? 0;
  const items = all<AdminCustomer>(
    db,
    `${SELECT} ${clause} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    ...params,
    limit,
    offset,
  );
  return { items, total, limit, offset };
}

export function getAdminCustomer(
  db: DatabaseSync,
  id: string,
): { customer: AdminCustomer; orders: CustomerOrder[] } | null {
  const customer = one<AdminCustomer>(db, `${SELECT} WHERE u.id = ?`, id);
  if (!customer) return null;

  const orders = all<Omit<CustomerOrder, "statusLabel">>(
    db,
    `SELECT o.id, o.code, o.total, o.status, o.created_at AS createdAt
       FROM orders o JOIN users u ON u.id = ?
      WHERE ${ORDER_MATCH}
      ORDER BY o.created_at DESC`,
    id,
  );
  return { customer, orders: orders.map((row) => ({ ...row, statusLabel: statusLabel(row.status) })) };
}

export function updateAdminCustomer(db: DatabaseSync, id: string, body: Record<string, unknown>): Result<AdminCustomer> {
  const existing = one<{ id: string }>(db, "SELECT id FROM users WHERE id = ?", id);
  if (!existing) return bad<AdminCustomer>("مشتری پیدا نشد.");

  const name = trimStr(body.name);
  if (name.length < 2 || name.length > 120) return bad<AdminCustomer>("نام مشتری باید بین ۲ تا ۱۲۰ نویسه باشد.");

  run(db, "UPDATE users SET name = ? WHERE id = ?", name, id);
  const found = getAdminCustomer(db, id);
  return found ? ok(found.customer) : bad<AdminCustomer>("ویرایش مشتری انجام نشد.");
}
