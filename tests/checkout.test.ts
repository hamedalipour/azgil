import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb, one, all, run } from "../src/lib/db.ts";
import { createCart, addToCart, setQty, cartLines, cartTotals } from "../src/lib/cart.ts";
import { createOrder, normalizePhone, validateCheckout } from "../src/lib/orders.ts";
import { shippingFor, money, FREE_SHIPPING_THRESHOLD, SHIPPING_COST } from "../src/lib/format.ts";

const buyer = {
  customerName: "علی رضایی",
  phone: "09121234567",
  city: "تهران",
  address: "خیابان ولیعصر پلاک ۱۲",
  shippingMethod: "post" as const,
};

function seeded(stock = 3) {
  const db = openDb(":memory:");
  run(db, "INSERT INTO categories (id, slug, name) VALUES ('c1','tea','چای')");
  run(db, "INSERT INTO products (id, slug, name, category_id, price, stock) VALUES ('p1','p1','چای سیاه','c1',500000,?)", stock);
  return db;
}

function cartWith(db: ReturnType<typeof seeded>, qty: number) {
  const cart = createCart(db);
  addToCart(db, cart, "p1", qty);
  return cart;
}

test("checkout: order above available stock is rejected and nothing changes", () => {
  const db = seeded(3);
  const cart = cartWith(db, 2);
  run(db, "UPDATE products SET stock = 1 WHERE id = 'p1'");
  const result = createOrder(db, cart, buyer, null);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.errors[0], /موجودی/);
  assert.equal(one<{ stock: number }>(db, "SELECT stock FROM products WHERE id='p1'")!.stock, 1);
  assert.equal(all(db, "SELECT id FROM orders").length, 0);
  assert.equal(all(db, "SELECT id FROM order_items").length, 0);
  assert.equal(cartLines(db, cart).length, 1, "cart must stay intact so the buyer can fix it");
});

test("checkout: successful order decrements stock, clears cart and keeps items", () => {
  const db = seeded(5);
  const cart = cartWith(db, 2);
  const result = createOrder(db, cart, buyer, null);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.total, 1079000);
  assert.equal(one<{ stock: number }>(db, "SELECT stock FROM products WHERE id='p1'")!.stock, 3);
  assert.equal(cartLines(db, cart).length, 0);
  // node:sqlite rows have a null prototype, so compare plain values.
  assert.deepEqual(all<{ qty: number }>(db, "SELECT qty FROM order_items").map((r) => r.qty), [2]);
  const stored = one<{ code: string; phone: string; total: number }>(db, "SELECT code, phone, total FROM orders");
  assert.equal(stored!.code, result.code);
  assert.equal(stored!.phone, "09121234567");
  assert.equal(stored!.total, 1079000);
});

test("checkout: failure while writing items rolls back the whole order", () => {
  const db = seeded(3);
  const cart = cartWith(db, 2);
  run(db, "CREATE TRIGGER boom BEFORE INSERT ON order_items BEGIN SELECT RAISE(ABORT,'boom'); END");
  const result = createOrder(db, cart, buyer, null);
  assert.equal(result.ok, false);
  assert.equal(all(db, "SELECT id FROM orders").length, 0);
  assert.equal(all(db, "SELECT id FROM order_items").length, 0);
  assert.equal(one<{ stock: number }>(db, "SELECT stock FROM products WHERE id='p1'")!.stock, 3);
  assert.equal(cartLines(db, cart).length, 1);
});

test("checkout: order codes do not collide", () => {
  const db = seeded(30);
  const cart = createCart(db);
  const codes = new Set<string>();
  for (let i = 0; i < 12; i++) {
    addToCart(db, cart, "p1", 1);
    const result = createOrder(db, cart, buyer, null);
    assert.equal(result.ok, true);
    if (result.ok) codes.add(result.code);
  }
  assert.equal(codes.size, 12);
  for (const code of codes) assert.match(code, /^AZ\d{6}-\d{4}(-\d+)?$/);
});

test("checkout: empty cart and invalid fields are rejected with Persian messages", () => {
  const db = seeded(5);
  assert.deepEqual(createOrder(db, null, buyer, null), { ok: false, errors: ["سبد خرید خالی است."] });
  assert.deepEqual(validateCheckout({ ...buyer, customerName: "اب" }).length, 1);
  assert.deepEqual(validateCheckout({ ...buyer, city: " " }).length, 1);
  assert.deepEqual(validateCheckout({ ...buyer, address: "خیابان ۱۲" }).length, 1);
  assert.deepEqual(validateCheckout({ ...buyer, email: "nope" }).length, 1);
  assert.deepEqual(validateCheckout({ ...buyer, customerName: "علی", address: "خیابان ۱۲۳" }), []);
});

test("phone normalisation accepts +98 and 0098 forms and rejects short numbers", () => {
  assert.equal(normalizePhone("+989121234567"), "09121234567");
  assert.equal(normalizePhone("00989121234567"), "09121234567");
  assert.equal(normalizePhone("9121234567"), "9121234567");
  assert.deepEqual(validateCheckout({ ...buyer, phone: "0912123456789" }).length, 1);
  assert.deepEqual(validateCheckout({ ...buyer, phone: "00989121234567" }), []);
});

test("cart: fractional or non-positive quantity never becomes a zero-qty line", () => {
  const db = seeded(5);
  const cart = cartWith(db, 1);
  setQty(db, cart, "p1", 0.5);
  assert.equal(cartLines(db, cart).length, 0);
  addToCart(db, cart, "p1", 2);
  setQty(db, cart, "p1", -3);
  assert.equal(cartLines(db, cart).length, 0);
  addToCart(db, cart, "p1", 2);
  setQty(db, cart, "p1", 1.9);
  assert.deepEqual(cartLines(db, cart).map((l) => l.qty), [1]);
});

test("cart: quantity is capped by the 20-unit limit and real stock", () => {
  const db = seeded(25);
  const cart = createCart(db);
  assert.equal(addToCart(db, cart, "p1", 50), 20);
  run(db, "UPDATE products SET stock = 3 WHERE id = 'p1'");
  setQty(db, cart, "p1", 10);
  assert.deepEqual(cartLines(db, cart).map((l) => l.qty), [3]);
});

test("shipping: free at the threshold, charged below, and pickup is always free", () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD - 1), SHIPPING_COST);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD), 0);
  const lines = [{ price: 500000, qty: 3 }] as never;
  assert.equal(cartTotals(lines, "post").total, 1500000);
  assert.equal(cartTotals([{ price: 500000, qty: 2 }] as never, "post").total, 1079000);
  assert.equal(cartTotals([{ price: 500000, qty: 1 }] as never, "pickup").shipping, 0);
});

test("format: prices render in Persian digits with the toman suffix", () => {
  assert.equal(money(1500000), "۱,۵۰۰,۰۰۰ تومان");
  assert.equal(money(0), "۰ تومان");
});
