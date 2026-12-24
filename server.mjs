// Local synthetic lab. Never expose this service to the internet.
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { products } from "./catalog.mjs";
import { initial, change, stock } from "./engine.mjs";
import { pathToFileURL } from "node:url";
export function api(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS demo(id INTEGER PRIMARY KEY, data TEXT NOT NULL)",
  );
  const load = () =>
    JSON.parse(
      db.prepare("SELECT data FROM demo WHERE id=1").get()?.data || "null",
    ) || initial();
  const save = (s) =>
    db
      .prepare("INSERT OR REPLACE INTO demo VALUES(1,?)")
      .run(JSON.stringify(s));
  const server = createServer(async (req, res) => {
    const send = (code, data) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    if (!/^127\.0\.0\.1:\d+$/.test(req.headers.host) || req.headers.origin)
      return send(403, { error: "Local CLI only" });
    const route = req.url;
    if (req.method === "GET") {
      const s = load();
      const data = {
        "/api/catalog": products,
        "/api/inventory": products.map((p) => ({
          id: p.id,
          sizes: p.options.map((option) => ({
            option,
            stock: stock(s, p, option),
          })),
        })),
        "/api/orders": s.orders,
        "/api/crm": s.orders
          .filter((o) => o.sync === "Synced")
          .map((o) => o.event),
        "/api/incidents": s.orders
          .filter((o) => o.sync === "Pending")
          .map((o) => o.id),
        "/api/cart": s.cart,
      }[route];
      return data
        ? send(200, { rev: s.rev, data })
        : send(404, { error: "Unknown endpoint" });
    }
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    )
      return send(400, { error: "Expected JSON" });
    const allowed = {
      "/api/cart": ["add", "minus", "remove"],
      "/api/orders": ["checkout", "cancel", "next"],
      "/api/inventory": ["stock", "hidden"],
      "/api/webhook": ["retry"],
    }[route];
    let body = "";
    try {
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16000) return send(413, { error: "Too large" });
      }
      const a = JSON.parse(body);
      if (!Array.isArray(allowed) || !allowed.includes(a.type))
        return send(400, { error: "Invalid action" });
      db.exec("BEGIN IMMEDIATE");
      try {
        const prev = load();
        if (
          a.type === "retry" &&
          prev.orders.some((o) => o.id === a.id && o.sync === "Synced")
        )
          a.rev = prev.rev;
        const next = change(prev, a);
        save(next);
        db.exec("COMMIT");
        return send(200, { rev: next.rev, duplicate: prev === next });
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } catch {
      return send(409, { error: "Check revision, options and availability" });
    }
  });
  server.on("close", () => db.close());
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  api("studio.sqlite").listen(4190, "127.0.0.1");
