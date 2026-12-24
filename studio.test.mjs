import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  row,
  product,
  change,
  openTimes,
  quote,
  stock,
} from "./engine.mjs";
import { pie, products, times } from "./catalog.mjs";
import { api } from "./server.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const id = crypto.randomUUID();
const add = { type: "add", rev: 0, rows: [row(product(1), pie ? "12″" : "8")] };
const placed = change(initial(), add);
const buy = {
  rev: 1,
  type: "checkout",
  id,
  method: pie ? "Delivery" : "Standard",
  time: openTimes(placed).at(-1),
  tip: 0,
  total: pie ? 2216 : 9800,
  fail: true,
};
test("Each option has valid pricing and stock", () => {
  for (const p of products)
    for (const opt of p.options)
      assert.ok(change(initial(), { ...add, rows: [row(p, opt)] }).cart.length);
  assert.throws(() =>
    change(initial(), { ...add, rows: [{ ...add.rows[0], unit: 0 }] }),
  );
  assert.throws(() => change(placed, add));
});
test("Portfolio example, promotion and inventory guard", () => {
  const rows = pie
    ? [...add.rows, row(product(5))]
    : [{ ...add.rows[0], quantity: 2 }];
  assert.equal(quote(rows).total, pie ? 2184 : 19600);
  assert.equal(quote(rows, "SAVE10").discount, pie ? 210 : 1960);
  const paused = change(placed, { type: "hidden", rev: 1, id: 1 });
  assert.throws(() => change(paused, { ...buy, rev: 2 }));
});
test("Idempotent order, cancellation and voided handoff", () => {
  const paid = change(placed, buy);
  assert.equal(change(paid, buy), paid);
  assert.equal(paid.orders[0].event.fee_cents, pie ? 500 : 0);
  const cancelled = change(paid, { type: "cancel", id, rev: 2 });
  assert.equal(
    stock(cancelled, product(1), add.rows[0].option),
    stock(initial(), product(1), add.rows[0].option),
  );
  assert.throws(() => change(cancelled, { type: "retry", id, rev: 3 }));
  assert.throws(() => change(cancelled, { type: "cancel", id, rev: 3 }));
});
if (pie)
  test("Reservations cannot overlap or resurrect. Waitlist works.", () => {
    const req = {
      type: "book",
      id,
      rev: 0,
      n: 2,
      time: times(initial()).at(-1),
      table: 0,
    };
    const s = change(initial(), req);
    assert.throws(() =>
      change(s, { ...req, rev: 1, id: crypto.randomUUID(), table: 1 }),
    );
    const next = change(s, { type: "unbook", rev: 1, id });
    assert.throws(() => change(next, { ...req, rev: 2, edit: true }));
    assert.equal(
      change(initial(), {
        ...req,
        n: 8,
        table: -1,
        time: times(initial()).find((t) => t.includes(":30:")),
      }).book[0].table,
      -1,
    );
  });
test("HTTP · persist across restart, retry webhook, deduplicate", async () => {
  const file = mkdtempSync(tmpdir() + "/lpd-demo-") + "/test.sqlite";
  let server;
  const start = () =>
    new Promise((resolve) => {
      server = api(file);
      server.listen(0, "127.0.0.1", resolve);
    });
  const stop = () => new Promise((resolve) => server.close(resolve));
  const call = async (k, a) => {
    const r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + k,
      a
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(a),
          }
        : {},
    );
    assert.equal(r.status, 200);
    return r.json();
  };
  await start();
  try {
    assert.equal((await call("catalog")).data.length, products.length);
    assert.equal((await call("inventory")).data.length, products.length);
    await call("cart", add);
    await call("orders", buy);
    await stop();
    await start();
    assert.equal((await call("orders", buy)).duplicate, true);
    assert.deepEqual((await call("incidents")).data, [id]);
    const retry = { type: "retry", rev: 2, id };
    await call("webhook", retry);
    assert.equal((await call("webhook", retry)).duplicate, true);
    assert.equal((await call("crm")).data.length, 1);
    assert.equal((await call("incidents")).data.length, 0);
  } finally {
    await stop();
  }
});
