import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb, run } from "../src/lib/db.ts";
import { checkAdminAuth } from "../src/lib/admin/auth.ts";
import * as common from "../src/lib/admin/common.ts";
import {
  createAdminProduct,
  deleteAdminProduct,
  listAdminProducts,
  updateAdminProduct,
} from "../src/lib/admin/products.ts";
import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from "../src/lib/admin/categories.ts";
import { createAdminPost, deleteAdminPost, listAdminPosts, updateAdminPost } from "../src/lib/admin/posts.ts";
import { getAdminOrder, listAdminOrders, setAdminOrderStatus } from "../src/lib/admin/orders.ts";
import { getAdminCustomer, listAdminCustomers } from "../src/lib/admin/customers.ts";

function seedDb() {
  const db = openDb(":memory:");
  run(db, "INSERT INTO categories (id, slug, name) VALUES ('c_veg', 'vegetables', 'سبزیجات')");
  return db;
}

function withToken<T>(fn: () => T): T {
  const previous = process.env.AZGIL_ADMIN_TOKEN;
  process.env.AZGIL_ADMIN_TOKEN = "test-admin-token";
  try {
    return fn();
  } finally {
    if (previous === undefined) delete process.env.AZGIL_ADMIN_TOKEN;
    else process.env.AZGIL_ADMIN_TOKEN = previous;
  }
}

test("admin auth: token must be configured, present and correct", () => {
  const previous = process.env.AZGIL_ADMIN_TOKEN;
  delete process.env.AZGIL_ADMIN_TOKEN;
  try {
    const missing = checkAdminAuth("Bearer test-admin-token");
    assert.equal(missing.ok, false);
    assert.equal(missing.ok === false ? missing.status : 0, 503);
  } finally {
    if (previous !== undefined) process.env.AZGIL_ADMIN_TOKEN = previous;
  }

  withToken(() => {
    assert.equal(checkAdminAuth(null).ok, false);
    assert.equal(checkAdminAuth("").ok, false);
    assert.equal(checkAdminAuth("Bearer wrong-token").ok, false);
    assert.equal(checkAdminAuth("token test-admin-token").ok, false);
    assert.equal(checkAdminAuth("Bearer test-admin-token").ok, true);
    assert.equal(checkAdminAuth("bearer test-admin-token").ok, true);
  });
});

test("products: validation rejects bad input before writing", () => {
  const db = seedDb();

  const noName = createAdminProduct(db, { categoryId: "c_veg", price: 1000 });
  assert.equal(noName.ok, false);

  const badCategory = createAdminProduct(db, { name: "خیار", categoryId: "c_missing", price: 1000 });
  assert.equal(badCategory.ok, false);
  assert.match(badCategory.ok === false ? badCategory.errors.join(" ") : "", /دستهٔ انتخاب‌شده وجود ندارد/);

  const badPrice = createAdminProduct(db, { name: "خیار", categoryId: "c_veg", price: -5 });
  assert.equal(badPrice.ok, false);

  const badOldPrice = createAdminProduct(db, { name: "خیار", categoryId: "c_veg", price: 1000, oldPrice: 800 });
  assert.equal(badOldPrice.ok, false);

  assert.equal(listAdminProducts(db).total, 0);
});

test("products: create, list, patch and soft delete", () => {
  const db = seedDb();

  const created = createAdminProduct(db, {
    name: "خیار گلخانه‌ای",
    categoryId: "c_veg",
    price: 45000,
    oldPrice: 52000,
    stock: 12,
    specs: { منشأ: "اصفهان", بسته: "بستهٔ ۵ کیلویی" },
    isFeatured: true,
  });
  assert.equal(created.ok, true);
  const product = created.ok ? created.data : assert.fail("product was not created");
  assert.equal(product.price, 45000);
  assert.equal(product.categoryName, "سبزیجات");
  assert.equal(product.isFeatured, true);
  assert.equal(product.isActive, true);
  assert.equal(product.specs, JSON.stringify({ "منشأ": "اصفهان", "بسته": "بستهٔ ۵ کیلویی" }));

  const listed = listAdminProducts(db, { q: "خیار" });
  assert.equal(listed.total, 1);

  const patched = updateAdminProduct(db, product.id, { price: 47000, stock: 8 });
  assert.equal(patched.ok, true);
  assert.equal(patched.ok ? patched.data.price : 0, 47000);
  assert.equal(patched.ok ? patched.data.name : "", "خیار گلخانه‌ای");

  const duplicated = createAdminProduct(db, { name: "خیار دوم", slug: product.slug, categoryId: "c_veg", price: 1000 });
  assert.equal(duplicated.ok, true);
  assert.notEqual(duplicated.ok ? duplicated.data.slug : "", product.slug);

  const removed = deleteAdminProduct(db, product.id);
  assert.equal(removed.ok, true);
  assert.equal(listAdminProducts(db, { active: true }).total, 1);
  assert.equal(listAdminProducts(db, { active: false }).total, 1);
  assert.equal(updateAdminProduct(db, "p_missing", { price: 1 }).ok, false);
});

test("categories: guarded delete and unique slugs", () => {
  const db = seedDb();

  const created = createAdminCategory(db, { name: "میوه", parentId: "c_veg" });
  assert.equal(created.ok, true);
  const category = created.ok ? created.data : assert.fail("category was not created");
  assert.equal(category.parentId, "c_veg");

  // دستهٔ والد زیردسته دارد
  const blockedByChild = deleteAdminCategory(db, "c_veg");
  assert.equal(blockedByChild.ok, false);

  assert.equal(deleteAdminCategory(db, category.id).ok, true);
  assert.equal(listAdminCategories(db).length, 1);

  createAdminProduct(db, { name: "سیب", categoryId: "c_veg", price: 1000 });
  const blockedByProduct = deleteAdminCategory(db, "c_veg");
  assert.equal(blockedByProduct.ok, false);
  assert.match(blockedByProduct.ok === false ? blockedByProduct.errors[0] ?? "" : "", /کالا دارد/);

  const selfParent = updateAdminCategory(db, "c_veg", { parentId: "c_veg" });
  assert.equal(selfParent.ok, false);
  assert.match(selfParent.ok === false ? selfParent.errors.join(" ") : "", /والد خودش/);
});

test("posts: create, auto excerpt, publish toggle and delete", () => {
  const db = seedDb();

  const created = createAdminPost(db, {
    title: "راهنمای نگهداری سبزیجات",
    body: "سبزیجات را در یخچال و در ظرف دربسته نگه دارید.",
  });
  assert.equal(created.ok, true);
  const post = created.ok ? created.data : assert.fail("post was not created");
  assert.equal(post.isPublished, true);
  assert.match(post.excerpt, /یخچال/);

  const unpublished = updateAdminPost(db, post.id, { isPublished: false });
  assert.equal(unpublished.ok, true);
  assert.equal(unpublished.ok ? unpublished.data.isPublished : true, false);
  assert.equal(listAdminPosts(db, { published: false }).total, 1);
  assert.equal(listAdminPosts(db, { published: true }).total, 0);

  assert.equal(createAdminPost(db, { title: "  " }).ok, false);
  assert.equal(updateAdminPost(db, "post_missing", { title: "x" }).ok, false);
  assert.equal(deleteAdminPost(db, post.id).ok, true);
  assert.equal(deleteAdminPost(db, post.id).ok, false);
});

function seedOrder(db: ReturnType<typeof seedDb>, id: string, code: string, phone: string, status = "pending") {
  run(
    db,
    `INSERT INTO orders (id, code, user_id, customer_name, phone, address, city, subtotal, total, status, created_at)
     VALUES (?, ?, NULL, 'سارا', ?, 'خیابان اول', 'تهران', 90000, 95000, ?, 1000)`,
    id,
    code,
    phone,
    status,
  );
  run(
    db,
    "INSERT INTO order_items (id, order_id, product_id, name, price, qty) VALUES (?, ?, 'p1', 'خیار', 45000, 2)",
    `${id}_i1`,
    id,
  );
}

test("orders: list, detail and status transitions", () => {
  const db = seedDb();
  seedOrder(db, "o1", "AZ-1001", "09121234567");
  seedOrder(db, "o2", "AZ-1002", "09120000000", "delivered");

  const listed = listAdminOrders(db);
  assert.equal(listed.total, 2);
  assert.equal(listed.counts.pending, 1);
  assert.equal(listed.counts.delivered, 1);
  assert.equal(listed.items[0]?.itemCount, 2);

  const filtered = listAdminOrders(db, { status: "delivered" });
  assert.equal(filtered.total, 1);

  const detail = getAdminOrder(db, "AZ-1001");
  assert.equal(detail?.items.length, 1);
  assert.equal(detail?.order.total, 95000);

  const moved = setAdminOrderStatus(db, "o1", "shipped");
  assert.equal(moved.ok, true);
  assert.equal(moved.ok ? moved.data.statusLabel : "", "ارسال‌شده");

  assert.equal(setAdminOrderStatus(db, "o1", "lost").ok, false);
  assert.equal(setAdminOrderStatus(db, "o_missing", "paid").ok, false);
});

test("customers: order aggregates by user and phone", () => {
  const db = seedDb();
  run(db, "INSERT INTO users (id, email, phone, name, created_at) VALUES ('u1', 'sara@example.com', '09121234567', 'سارا', 900)");
  run(db, "INSERT INTO users (id, email, phone, name, created_at) VALUES ('u2', NULL, '09129999999', 'بدون سفارش', 950)");
  seedOrder(db, "o1", "AZ-2001", "09121234567");
  seedOrder(db, "o2", "AZ-2002", "09121234567", "canceled");

  const listed = listAdminCustomers(db);
  assert.equal(listed.total, 2);
  const sara = listed.items.find((row) => row.id === "u1");
  assert.equal(sara?.ordersCount, 2);
  // سفارش لغوشده در مبلغ کل حساب نمی‌شود
  assert.equal(sara?.totalSpent, 95000);
  assert.equal(sara?.lastOrderAt, 1000);

  const search = listAdminCustomers(db, { q: "sara" });
  assert.equal(search.total, 1);

  const detail = getAdminCustomer(db, "u1");
  assert.equal(detail?.orders.length, 2);
  assert.equal(detail?.orders[0]?.statusLabel, "در انتظار تأیید");
});

test("guard: requests without a valid token never reach the handler", () => {
  const { guard } = common;
  const previous = process.env.AZGIL_ADMIN_TOKEN;
  delete process.env.AZGIL_ADMIN_TOKEN;
  try {
    const unconfigured = guard(new Request("https://example.test/"));
    assert.equal(unconfigured.ok, false);
    assert.equal(unconfigured.ok === false ? unconfigured.status : 0, 503);
  } finally {
    if (previous !== undefined) process.env.AZGIL_ADMIN_TOKEN = previous;
  }

  process.env.AZGIL_ADMIN_TOKEN = "route-token";
  try {
    const denied = guard(new Request("https://example.test/"));
    assert.equal(denied.ok, false);
    assert.equal(denied.ok === false ? denied.status : 0, 401);

    const allowed = guard(new Request("https://example.test/", { headers: { authorization: "Bearer route-token" } }));
    assert.equal(allowed.ok, true);
  } finally {
    delete process.env.AZGIL_ADMIN_TOKEN;
  }
});
