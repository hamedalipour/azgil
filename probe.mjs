import { openDb, one, all, run } from "./src/lib/db.ts";
import { createCart, addToCart, cartLines, isGuestCart, mergeCarts } from "./src/lib/cart.ts";
import { createSession, upsertUserByEmail, revokeSession, findSessionUser } from "./src/lib/auth.ts";

const db = openDb(":memory:");
run(db, "INSERT INTO categories (id,slug,name) VALUES ('c1','tea','tea')");
run(db, "INSERT INTO products (id,slug,name,category_id,price,stock) VALUES ('p1','p1','A','c1',500000,10)");
run(db, "INSERT INTO products (id,slug,name,category_id,price,stock) VALUES ('p2','p2','B','c1',900000,10)");

const guest = createCart(db);
addToCart(db, guest, "p1", 2);
addToCart(db, guest, "p2", 1);
const user = upsertUserByEmail(db, "a@example.com");
const { token, cartId } = createSession(db, user.id, guest);
console.log("P1 user cart differs from guest:", cartId !== guest);
console.log("P2 merged lines:", JSON.stringify(cartLines(db, cartId).map(l => [l.productId, l.qty])));
console.log("P3 guest cart row deleted:", !one(db, "SELECT id FROM carts WHERE id = ?", guest));
console.log("P4 stale guest id still counts as guest cart:", isGuestCart(db, guest));
console.log("P5 session valid:", Boolean(findSessionUser(db, token)));
revokeSession(db, token);
console.log("P6 session revoked:", findSessionUser(db, token) === null);
const second = createSession(db, user.id, null);
console.log("P7 relogin keeps same cart:", second.cartId === cartId);
console.log("P8 cart rows for user:", all(db, "SELECT id FROM carts WHERE user_id = ?", user.id).length);

const coerce = (q) => Number(q ?? 1) || 1;
console.log("P9 route qty 0 ->", coerce(0));
console.log("P10 route qty 'abc' ->", coerce("abc"));

run(db, "UPDATE products SET stock = 3 WHERE id='p2'");
addToCart(db, cartId, "p2", 3);
const g2 = createCart(db);
addToCart(db, g2, "p2", 3);
mergeCarts(db, g2, cartId);
console.log("P11 merged qty under stock cap 3:", cartLines(db, cartId).find(l => l.productId === "p2").qty);
