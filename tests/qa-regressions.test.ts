import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb, one, run } from "../src/lib/db.ts";
import { createCart, addToCart, setQty, coerceQty, cartLines, mergeCarts, userCart } from "../src/lib/cart.ts";
import { requestCode, verifyCode } from "../src/lib/otp/service.ts";
import { getCategory, listCategories } from "../src/lib/catalog.ts";

function seeded() {
  const db = openDb(":memory:");
  run(db, "INSERT INTO categories (id, slug, name) VALUES ('c1','tea','چای')");
  run(db, "INSERT INTO products (id, slug, name, category_id, price, stock) VALUES ('p1','p1','چای سیاه','c1',500000,10)");
  return db;
}

test("regression: the cart minus button at qty 1 removes the line instead of resetting it to 1", () => {
  const db = seeded();
  const cart = createCart(db);
  addToCart(db, cart, "p1", 1);
  // cart-view sends line.qty - 1, i.e. 0
  setQty(db, cart, "p1", coerceQty(0));
  assert.equal(cartLines(db, cart).length, 0);
  // other boundary values keep their documented meaning
  addToCart(db, cart, "p1", 1);
  setQty(db, cart, "p1", coerceQty(undefined));
  assert.deepEqual(cartLines(db, cart).map((l) => l.qty), [1]);
  setQty(db, cart, "p1", coerceQty("abc"));
  assert.deepEqual(cartLines(db, cart).map((l) => l.qty), [1]);
  setQty(db, cart, "p1", coerceQty(-3));
  assert.equal(cartLines(db, cart).length, 0);
});

test("regression: logging into a second account does not drain the first account's cart", () => {
  const db = seeded();
  run(db, "INSERT INTO users (id, email, created_at) VALUES ('u1','a@example.com',1)");
  run(db, "INSERT INTO users (id, email, created_at) VALUES ('u2','b@example.com',1)");
  const firstCart = userCart(db, "u1");
  addToCart(db, firstCart, "p1", 2);
  // a stale cart cookie from account 1 is still in the browser when account 2 logs in
  const secondCart = userCart(db, "u2");
  mergeCarts(db, firstCart, secondCart);
  assert.deepEqual(cartLines(db, firstCart).map((l) => l.qty), [2]);
  assert.equal(cartLines(db, secondCart).length, 0);
});

test("regression: OTP destination is matched case-insensitively, so verify cannot be broken by capitalisation", async () => {
  const db = seeded();
  const req = await requestCode(db, "email", "Mixed@Example.com", "203.0.113.20");
  assert.equal(req.ok, true);
  if (!req.ok) return;
  const code = req.result.devValue ?? "";
  assert.match(code, /^\d{6}$/);
  const verified = verifyCode(db, "email", "mixed@example.com", code);
  assert.equal(verified.ok, true);
  const stored = one<{ destination: string }>(db, "SELECT destination FROM verification_codes");
  assert.equal(stored!.destination, "mixed@example.com");
});

test("regression: requests without a client IP still hit the per-IP rate limit", async () => {
  const db = seeded();
  let accepted = 0;
  let limited = 0;
  for (let i = 0; i < 25; i++) {
    const outcome = await requestCode(db, "email", `no-ip-${i}@example.com`, null);
    if (outcome.ok) accepted++;
    else if (outcome.reason === "rate_limited") limited++;
  }
  assert.equal(accepted, 20);
  assert.equal(limited, 5);
  assert.equal(one<{ ip: string }>(db, "SELECT ip FROM verification_codes LIMIT 1")!.ip, "unknown");
});

test("regression: a parent category counts the products in its subcategories", () => {
  const db = seeded();
  run(db, "INSERT INTO categories (id, slug, name, parent_id, sort) VALUES ('rice','rice','برنج','c1',1)");
  run(db, "INSERT INTO products (id, slug, name, category_id, price, stock) VALUES ('p2','p2','برنج طارم','rice',900000,5)");
  run(db, "INSERT INTO products (id, slug, name, category_id, price, stock) VALUES ('p3','p3','برنج هاشمی','rice',1200000,5)");
  const parent = getCategory(db, "tea");
  assert.equal(parent!.productCount, 3);
  const rice = getCategory(db, "rice");
  assert.equal(rice!.productCount, 2);
  const listed = listCategories(db).find((c) => c.slug === "tea");
  assert.equal(listed!.productCount, 3);
  // inactive products stay out of both counts
  run(db, "UPDATE products SET is_active = 0 WHERE id = 'p2'");
  assert.equal(getCategory(db, "tea")!.productCount, 2);
  assert.equal(listCategories(db).find((c) => c.slug === "tea")!.productCount, 2);
});
