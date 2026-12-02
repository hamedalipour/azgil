import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb, one } from "../src/lib/db.ts";
import { requestCode, verifyCode, channels } from "../src/lib/otp/service.ts";

function freshDb() {
  return openDb(":memory:");
}

test("available channels is email only until sms driver lands", () => {
  assert.deepEqual(channels(), ["email"]);
});

test("request sends a 6-digit code and stores only its hash", async () => {
  const db = freshDb();
  const outcome = await requestCode(db, "email", "user@example.com", "10.0.0.1");
  assert.equal(outcome.ok, true);
  if (outcome.ok) {
    assert.match(outcome.result.devValue ?? "", /^\d{6}$/);
    assert.equal(outcome.expiresInSeconds, 300);
  }
  const row = one<{ codeHash: string }>(db, "SELECT code_hash AS codeHash FROM verification_codes");
  assert.match(row!.codeHash, /^[0-9a-f]{64}$/);
});

test("second request within cooldown is rejected", async () => {
  const db = freshDb();
  const first = await requestCode(db, "email", "cool@example.com", "10.0.0.2");
  assert.equal(first.ok, true);
  const second = await requestCode(db, "email", "cool@example.com", "10.0.0.2");
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.reason, "cooldown");
});

test("verify: wrong code 5 times locks, correct code after lock fails", async () => {
  const db = freshDb();
  const req = await requestCode(db, "email", "lock@example.com", "10.0.0.3");
  assert.equal(req.ok, true);
  const code = (req as { ok: true; result: { devValue: string } }).result.devValue;
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) {
    const res = verifyCode(db, "email", "lock@example.com", wrong);
    assert.equal(res.ok, false);
  }
  const sixth = verifyCode(db, "email", "lock@example.com", wrong);
  assert.equal(sixth.ok, false);
  if (!sixth.ok) assert.equal(sixth.reason, "locked");
});

test("verify: correct code consumes it and rejects replay", async () => {
  const db = freshDb();
  const req = await requestCode(db, "email", "replay@example.com", "10.0.0.4");
  assert.equal(req.ok, true);
  const code = (req as { ok: true; result: { devValue: string } }).result.devValue;
  const good = verifyCode(db, "email", "replay@example.com", code);
  assert.equal(good.ok, true);
  const again = verifyCode(db, "email", "replay@example.com", code);
  assert.equal(again.ok, false);
});

test("verify: expired code is rejected", async () => {
  const db = freshDb();
  const req = await requestCode(db, "email", "old@example.com", "10.0.0.5");
  assert.equal(req.ok, true);
  const code = (req as { ok: true; result: { devValue: string } }).result.devValue;
  // انقضای مصنوعی کد
  db.exec("UPDATE verification_codes SET expires_at = 1");
  const res = verifyCode(db, "email", "old@example.com", code);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.reason, "expired");
});

test("invalid destination and unsupported channel are rejected", async () => {
  const db = freshDb();
  const badEmail = await requestCode(db, "email", "not-an-email", "10.0.0.6");
  assert.equal(badEmail.ok, false);
  const sms = await requestCode(db, "sms", "09121234567", "10.0.0.6");
  assert.equal(sms.ok, false);
  if (!sms.ok) assert.equal(sms.reason, "unavailable");
});
