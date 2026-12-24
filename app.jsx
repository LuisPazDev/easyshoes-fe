import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  products as list,
  brand,
  pie,
  prefix,
  stages,
  times,
  baseToppings,
} from "./catalog.mjs";
import {
  product,
  initial,
  key,
  row,
  quote,
  toppings,
  available,
  tables,
  stock,
  change,
  openTimes,
} from "./engine.mjs";
const db = prefix + "-studio19",
  money = (n) => "$" + (n / 100).toFixed(2),
  date = (t) =>
    new Date(t).toLocaleString("en-US", {
      timeZone: "America/Chicago",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  uid = () => crypto.randomUUID();
let memory = false,
  fallback = initial();
function read() {
  if (memory) return fallback;
  try {
    const v = JSON.parse(localStorage.getItem(db) || "null") || initial();
    if (
      !Object.keys(initial()).every(
        (k) =>
          typeof v[k] === typeof initial()[k] &&
          v[k] != null &&
          Array.isArray(v[k]) === Array.isArray(initial()[k]),
      ) ||
      !v.cart.every((r) => product(r.id))
    )
      throw Error();
    return v;
  } catch {
    memory = true;
    return fallback;
  }
}
function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function Pick({ name, value, items, set }) {
  return (
    <label>
      {name}
      <select
        aria-label={name}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {items.map((x) => (
          <option key={x} value={x}>
            {x === "" ? "Any" : x}
          </option>
        ))}
      </select>
    </label>
  );
}
function Photo({ p, zoom = false }) {
  return (
    <div
      role="img"
      aria-label={p.name + " · " + p.detail}
      className="photo"
      style={{
        backgroundImage: "url(" + IMAGES["studio" + p.sheet] + ")",
        backgroundSize: zoom ? "510% 510%" : "305% 305%",
        backgroundPosition: [p.tile % 3, Math.floor(p.tile / 3)]
          .map((x) => (zoom ? 8.54 + x * 41.46 : 0.61 + x * 49.39) + "%")
          .join(" "),
      }}
    />
  );
}
function App() {
  const [s, S] = use(read),
    [page, P] = use(location.hash === "#kitchen" ? "Kitchen" : ""),
    [err, E] = use(""),
    [current, C] = use(1),
    [ticket, T] = use(""),
    [edit, B] = use(""),
    [q, Q] = use(""),
    [f, F] = use({}),
    [code, D] = use(""),
    [method, M] = use(pie ? "Pickup" : s.preference),
    [tip, I] = use(0),
    [slot, H] = use(""),
    [test, X] = use("Normal"),
    [busy, W] = use(false);
  const ref = useRef(),
    p = product(current),
    order = s.orders.find((o) => o.id === ticket) || s.orders[0],
    count = s.cart.reduce((a, r) => a + r.quantity, 0),
    bill = quote(s.cart, s.deal ? code : "", method, tip),
    slots = openTimes(s),
    time = slots.includes(slot) ? slot : "";
  const [, refresh] = use(0);
  useEffect(() => {
    if (pie && page) {
      const timer = setInterval(() => refresh(Date.now()), 15000);
      return () => clearInterval(timer);
    }
  }, [page]);
  function show(x) {
    if (x === "Checkout" && pie) H(openTimes(s)[0] || "");
    E("");
    P(x);
  }
  useEffect(() => {
    const sync = () => S(read());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (page) {
      ref.current.showModal();
      ref.current.scrollTop = 0;
      ref.current.querySelector("h2").focus();
    } else ref.current.close();
  }, [page, current]);
  async function act(type, args = {}, after) {
    try {
      await (
        navigator.locks
          ? navigator.locks.request.bind(navigator.locks)
          : (_, fn) => fn()
      )(db, () => {
        const prev = read();
        S(prev);
        const next = change(prev, { type, rev: s.rev, ...args });
        fallback = next;
        if (!memory)
          try {
            localStorage.setItem(db, JSON.stringify(next));
          } catch {
            memory = true;
          }
        S(next);
        E("");
        after?.();
      });
    } catch (e) {
      E(e.message);
    }
  }
  function inspect(id) {
    C(id);
    show("Details");
    act("recent", { id });
  }
  function add(...rows) {
    act("add", { rows }, () => show("Bag"));
  }
  function receipt(id) {
    T(id);
    show("Order");
  }
  function checkout(e) {
    e.preventDefault();
    if (busy) return;
    W(true);
    E("");
    (async () => {
      try {
        if (test === "Payment declined")
          throw Error(
            "Demo decline. Your bag is safe. Select Normal to retry.",
          );
        if (test === "Price mismatch")
          throw Error("Price mismatch. Review your bag and retry normally.");
        if (
          !pie &&
          s.cart.every((r) => r.id <= 6) &&
          test !== "Offline quote"
        ) {
          const res = await fetch(API + "/api/quote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: s.cart.map(({ id, option, quantity }) => ({
                id,
                option,
                quantity,
              })),
            }),
            signal: AbortSignal.timeout(8000),
          }).catch(() => null);
          if (!res?.ok)
            throw Error("Quote unavailable. Retry or choose Offline quote.");
          const data = await res.json();
          if (
            data.count !== count ||
            data.total !== bill.subtotal ||
            data.currency !== "USD" ||
            data.simulation !== true
          )
            throw Error("Price mismatch. Bag preserved.");
        }
        const id = uid();
        await act(
          "checkout",
          {
            id,
            method,
            tip,
            time,
            code,
            total: bill.total,
            fail: test === "Lost acknowledgement",
          },
          () => {
            D("");
            H("");
            X("Normal");
            I(0);
            receipt(id);
          },
        );
      } catch (e) {
        E(e.message);
      } finally {
        W(false);
      }
    })();
  }
  function filter(k, v) {
    F({ ...f, [k]: v });
  }
  const inStock = (p, o) => stock(s, p, o) > 0;
  let results = list.filter(
    (p) =>
      [p.name, p.detail, p.category, p.group]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()) &&
      ["group", "category", "color"].every((k) => !f[k] || p[k] === f[k]) &&
      (!f.size || p.options.includes(f.size)) &&
      (!f.max || p.price <= +f.max * 100) &&
      (!f.stock ||
        p.options.some((o) => (!f.size || o === f.size) && inStock(p, o))) &&
      (!f.fav || s.fav.includes(p.id)),
  );
  if (f.sort)
    results.sort(
      (a, b) => (a.price - b.price) * (f.sort === "Low first" ? 1 : -1),
    );
  function clear() {
    Q("");
    F({});
  }
  function links(ids) {
    return (
      <div className="row">
        {ids.map((id) => (
          <button key={id} onClick={() => inspect(id)}>
            {product(id).name} ↗
          </button>
        ))}
      </div>
    );
  }
  function card(x) {
    return (
      <article key={x.id}>
        <button className="pic" onClick={() => inspect(x.id)}>
          <Photo p={x} />
        </button>
        <div className="pad">
          <div className="row split">
            <button className="title" onClick={() => inspect(x.id)}>
              {x.name}
            </button>
            <b>{money(x.price)}</b>
          </div>
          <p>{x.detail}</p>
          <Quick
            key={f.size || "all"}
            x={x}
            size={f.size}
            s={s}
            add={add}
            act={act}
            inspect={inspect}
          />
        </div>
      </article>
    );
  }
  function historic(o) {
    return (
      <button key={o.id} onClick={() => receipt(o.id)}>
        #{o.id.slice(0, 6)} · {date(o.at)} · {money(o.bill.total)} · {o.status}
      </button>
    );
  }
  const nav = (x, n = x) => <button onClick={() => show(x)}>{n}</button>;
  const status = (o) => (
    <>
      <h3>
        #{o.id.slice(0, 6)} · {o.status}
      </h3>
      <p>
        {o.method} · {pie ? date(o.time) + " Dallas" : o.address}{" "}
        {o.delay ? " +" + o.delay + " min" : ""} {o.priority ? " · Rush" : ""}
      </p>
    </>
  );
  const lines = (o) =>
    o.rows.map((r) => (
      <p key={key(r)}>
        {r.quantity} × {product(r.id).name} · {r.option} {r.recipe}{" "}
        <b>{money(r.unit * r.quantity)}</b>
      </p>
    ));
  const controls = (o) => (
    <div className="row">
      {stages.includes(o.status) && o.status !== stages.at(-1) && (
        <button className="dark" onClick={() => act("next", { id: o.id })}>
          {stages[stages.indexOf(o.status) + 1]} →
        </button>
      )}
      {stages.slice(0, pie ? 4 : 2).includes(o.status) && (
        <>
          <button onClick={() => act("cancel", { id: o.id })}>
            Cancel order
          </button>
          {pie && (
            <>
              <button onClick={() => act("priority", { id: o.id })}>
                Toggle rush
              </button>
              <button onClick={() => act("delay", { id: o.id })}>
                +10 min
              </button>
            </>
          )}
        </>
      )}
      <button
        disabled={o.status === "Cancelled"}
        onClick={() => act("retry", { id: o.id })}
      >
        {o.sync === "Pending" ? "Retry handoff" : "Replay event"}
      </button>
    </div>
  );
  const board = (
    <>
      {!s.orders.length && (
        <p>Orders appear here after checkout in this browser.</p>
      )}
      {[...s.orders]
        .sort(
          (a, b) =>
            Number(!!b.priority) - Number(!!a.priority) ||
            String(a.time).localeCompare(String(b.time)),
        )
        .map((o) => (
          <section key={o.id}>
            {status(o)}
            {lines(o)}
            <p>Demo CRM · {o.sync}</p>
            {controls(o)}
          </section>
        ))}
    </>
  );
  return (
    <>
      <div className="strip">
        Interactive demo ·{" "}
        {s.deal ? "Save 10% with SAVE10" : "Sample prices in USD"} · No real
        charges
      </div>
      {memory && (
        <p role="alert">
          Temporary session. This tab cannot sync or save changes.
        </p>
      )}
      <header>
        <a className="brand" href="#top">
          {brand}
          <i>.</i>
        </a>
        <div className="row">
          {pie ? (
            <>
              <button
                onClick={() => {
                  B("");
                  show("Reservations");
                }}
              >
                Reserve
              </button>
              {nav("Kitchen")}
            </>
          ) : (
            <>
              {nav("Saved", "Saved " + s.fav.length)}
              {nav("Account")}
            </>
          )}
          {nav("History", "Orders")}
          {nav("Studio", "Admin")}
          <button className="bag dark" onClick={() => show("Bag")}>
            {pie ? "Cart" : "Bag"} ({count})
          </button>
        </div>
      </header>
      <main id="top">
        <div className="hero">
          <div>
            <small>
              {pie ? "Dallas  /  Pizza kitchen" : "Collection  /  Motion 01"}
            </small>
            <h1>
              {pie ? (
                <>
                  Meet your <br />
                  new slice.
                </>
              ) : (
                <>
                  Made to <br />
                  move.
                </>
              )}
            </h1>
            <p>
              {pie
                ? "Build your pie, pick a time, then follow it through the kitchen."
                : "From the first train to the last mile. Find your everyday pair."}
            </p>
            <div className="row">
              <a className="dark" href="#shop">
                {pie ? "See menu" : "Shop all"} ↓
              </a>
              <button onClick={() => inspect(1)}>
                {pie ? "Build a pizza" : "Explore Motion"} ↗
              </button>
            </div>
          </div>
          <img
            src={pie ? "studio1.webp" : "studio0.webp"}
            alt={
              pie
                ? "Pizza with basil and a slice lifted"
                : "Cream Motion runners with orange laces"
            }
          />
        </div>
        <div id="shop">
          <div className="row split">
            <h2>{pie ? "On the menu" : "The collection"}</h2>
            <input
              type="search"
              placeholder={
                pie ? "Search by ingredient" : "Search by style or color"
              }
              aria-label="Search"
              list="ideas"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <datalist id="ideas">
              {results.map((x) => (
                <option key={x.id}>{x.name}</option>
              ))}
            </datalist>
          </div>
          <div className="row">
            {["All", ...new Set(list.map((x) => x.category))].map((k) => (
              <button
                key={k}
                className={(f.category || "All") === k ? "dark" : ""}
                onClick={() => filter("category", k === "All" ? "" : k)}
              >
                {k}
              </button>
            ))}
            {!pie && (
              <>
                <button onClick={() => show("Compare")}>
                  Compare ({s.compare.length})
                </button>
                <button onClick={() => show("Guide")}>Size guide</button>
              </>
            )}
            <button onClick={clear}>Clear filters</button>
          </div>
          <div className="row filters">
            {(!pie
              ? [
                  ["group", "Department", ["Men", "Women", "Kids"]],
                  [
                    "size",
                    "US size",
                    Array.from({ length: 12 }, (_, i) => String(i + 1)),
                  ],
                  [
                    "color",
                    "Color",
                    [...new Set(list.map((p) => p.color))].sort(),
                  ],
                  ["max", "Max USD", ["50", "100", "130", "160"]],
                ]
              : []
            )
              .concat([["sort", "Price", ["Low first", "High first"]]])
              .map(([k, n, items]) => (
                <Pick
                  key={k}
                  name={n}
                  items={["", ...items]}
                  value={f[k] || ""}
                  set={(v) => filter(k, v)}
                />
              ))}
            <label>
              <input
                type="checkbox"
                checked={!!f.stock}
                onChange={(e) => filter("stock", e.target.checked)}
              />{" "}
              In stock
            </label>
            <span>{results.length} results</span>
          </div>
        </div>
        {!page && err && <p role="alert">{err}</p>}
        {!results.length && <p>No matches. Clear filters to start over.</p>}
        <div className="grid">{results.map(card)}</div>
        {!!s.recent.length && (
          <>
            <h2>Recently viewed</h2>
            {links(s.recent)}
          </>
        )}
        {!pie && (
          <div className="story">
            <img src="studio7.webp" alt="City run in cream sneakers" />
            <div>
              <small>City miles</small>
              <h2>Off the clock.</h2>
              <button
                onClick={() => {
                  Q("");
                  F({ category: "Sport" });
                  location.hash = "shop";
                  document.querySelector("#shop").scrollIntoView();
                }}
              >
                Shop sport ↑
              </button>
            </div>
          </div>
        )}
        <footer>
          Luis Paz Dev · Educational storefront · AI-generated product
          illustrations · Fictional data saved in this browser.{" "}
          {nav("Studio", "Explore operations")}
        </footer>
      </main>
      <dialog
        ref={ref}
        aria-labelledby="dialogTitle"
        onCancel={(e) => (busy ? e.preventDefault() : show(""))}
      >
        <div className="row split bar">
          <h2 tabIndex={-1} id="dialogTitle">
            {page === "Order"
              ? pie
                ? "Order tracker"
                : "Demo check complete"
              : page === "Bag" && pie
                ? "Cart"
                : page}
          </h2>
          <button className="close" disabled={busy} onClick={() => show("")}>
            Close ×
          </button>
        </div>
        {err && <p role="alert">{err}</p>}
        {page === "Details" && (
          <Detail key={current} {...{ p, s, add, links, inspect }} />
        )}
        {page === "Saved" &&
          (s.fav.length
            ? links(s.fav)
            : "Tap Save on a style to keep it here.")}
        {page === "Compare" && (
          <>
            {s.compare.length === 0 && "Select Compare on up to three styles."}
            {s.compare.map((id) => (
              <section key={id}>
                <b>
                  {product(id).name} · {money(product(id).price)} ·{" "}
                  {product(id).category}
                </b>
                <p>
                  {product(id).detail} ·{" "}
                  {product(id)
                    .options.filter((x) => inStock(product(id), x))
                    .join(", ") || "Sold out"}
                </p>
                <button onClick={() => inspect(id)}>Details</button>
                <button onClick={() => act("compare", { id })}>Remove</button>
              </section>
            ))}
          </>
        )}
        {page === "Guide" && (
          <p>
            Illustrative fit guide · US whole sizes. Measure heel to longest toe
            in inches. Allow about ⅓ inch per full size. Men 6 ≈ 9¼″, women 6 ≈
            8¾″, youth 1 ≈ 7¾″. Between sizes? Try the larger option.
          </p>
        )}
        {page === "Account" && (
          <>
            <h3>Alex · Synthetic customer</h3>
            <Pick
              name="Saved address"
              items={["Home · Demo TX", "Office · Demo TX"]}
              value={s.address}
              set={(value) => act("address", { value })}
            />
            <Pick
              name="Preferred shipping"
              items={["Standard", "Express"]}
              value={s.preference}
              set={(value) => {
                M(value);
                act("preference", { value });
              }}
            />
            {nav("History")}
          </>
        )}
        {page === "History" && (
          <>
            {s.orders.length ? s.orders.map(historic) : "No demo orders yet."}
          </>
        )}
        {page === "Bag" && (
          <>
            {!count ? (
              "Your cart is empty."
            ) : (
              <>
                {s.cart.map((r) => (
                  <section className="item" key={key(r)}>
                    {lines({ rows: [r] })}
                    <button onClick={() => act("remove", { value: key(r) })}>
                      Remove
                    </button>
                    <button onClick={() => add({ ...r, quantity: 1 })}>
                      +1
                    </button>
                    {r.quantity > 1 && (
                      <button onClick={() => act("minus", { value: key(r) })}>
                        −1
                      </button>
                    )}
                  </section>
                ))}
                <h3>Subtotal {money(bill.subtotal)}</h3>
                <button className="cta dark" onClick={() => show("Checkout")}>
                  Demo checkout →
                </button>
                {pie && !s.cart.some((r) => r.id === 5) && (
                  <button onClick={() => add(row(product(5)))}>
                    Add citrus iced tea · $4.50
                  </button>
                )}
              </>
            )}
          </>
        )}
        {page === "Checkout" && (
          <form onSubmit={checkout}>
            <fieldset disabled={busy}>
              <h3>1 · Fulfillment</h3>
              <Pick
                name={pie ? "Order type" : "Shipping"}
                items={pie ? ["Pickup", "Delivery"] : ["Standard", "Express"]}
                value={method}
                set={M}
              />
              {pie && (
                <label>
                  Dallas time
                  <select
                    required
                    value={time}
                    onChange={(e) => H(e.target.value)}
                  >
                    {!time && <option value="">Select another time</option>}
                    {slots.map((t) => (
                      <option key={t} value={t}>
                        {date(t)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!pie && (
                <p>
                  Standard · 4–6 days · tax included. Express · 1–2 days · $12
                  plus illustrative 8.25% tax on merchandise.
                </p>
              )}
              {method !== "Pickup" && <p>{s.address} · Sample address</p>}
              {pie && (
                <Pick
                  name="Tip %"
                  items={[0, 10, 15, 20]}
                  value={tip}
                  set={(x) => I(+x)}
                />
              )}
              <label>
                Promo code
                <input
                  maxLength={12}
                  value={code}
                  placeholder="Optional"
                  onChange={(e) => D(e.target.value.trim().toUpperCase())}
                />
              </label>
              <h3>2 · Review and simulate payment</h3>
              {lines({ rows: s.cart })}
              <Summary bill={bill} />
              <Pick
                name="Test scenario"
                items={[
                  "Normal",
                  "Payment declined",
                  "Lost acknowledgement",
                  ...(pie ? [] : ["Price mismatch", "Offline quote"]),
                ]}
                value={test}
                set={X}
              />
              <p>
                {pie
                  ? "Local kitchen simulation"
                  : s.cart.every((r) => r.id <= 6) && test !== "Offline quote"
                    ? "API price check · only SKU, size and quantity"
                    : "Browser price check"}{" "}
                · Test card •••• 4242
              </p>
              <button
                className="cta dark"
                disabled={busy || !count || (pie && !slots.includes(time))}
              >
                {busy ? "Checking…" : "Confirm demo " + money(bill.total)}
              </button>
            </fieldset>
          </form>
        )}
        {page === "Order" && order && (
          <>
            {status(order)}
            {lines(order)}
            <Summary bill={order.bill} />
            <p>Demo CRM · {order.sync} · Local only</p>
            <div className="row">
              <button
                onClick={() =>
                  download(
                    order.id + ".json",
                    JSON.stringify(order.event, null, 2),
                  )
                }
              >
                Download order JSON
              </button>
              <button
                onClick={() =>
                  download(
                    "invoice-" + order.id + ".txt",
                    [
                      brand + " · DEMO INVOICE · USD · NOT CHARGED",
                      order.id,
                      order.at,
                      order.method,
                      ...order.rows.map(
                        (r) =>
                          r.quantity +
                          " × " +
                          product(r.id).name +
                          " " +
                          r.option +
                          " " +
                          r.recipe +
                          " " +
                          money(r.unit * r.quantity),
                      ),
                      ...Object.entries(order.bill).map(
                        ([k, v]) => k + " " + money(v),
                      ),
                    ].join("\n"),
                  )
                }
              >
                Download invoice
              </button>
              <button disabled={!!count} onClick={() => add(...order.rows)}>
                Reorder into empty cart
              </button>
              {!pie && order.status === "Delivered" && (
                <button onClick={() => act("next", { id: order.id })}>
                  Request return
                </button>
              )}
              {order.status === "Received" && (
                <button onClick={() => act("cancel", { id: order.id })}>
                  Cancel order
                </button>
              )}
              {nav(
                pie ? "Kitchen" : "Studio",
                pie ? "Kitchen board" : "Manage shipment",
              )}
            </div>
          </>
        )}
        {page === "Kitchen" && (
          <>
            <a className="dark" target="_blank" rel="noopener" href="#kitchen">
              Open separate board ↗
            </a>
            {board}
          </>
        )}
        {page === "Reservations" && (
          <Reserve key={edit} {...{ s, act, edit, B }} />
        )}
        {page === "Studio" && <Studio {...{ s, act, board, show, B }} />}
      </dialog>
    </>
  );
}
function Summary({ bill }) {
  return (
    <section>
      {Object.entries(bill).map(([k, v]) => (
        <div className="row split" key={k}>
          <span>{k}</span>
          <b>
            {k === "discount" ? "−" : ""}
            {money(v)}
          </b>
        </div>
      ))}
    </section>
  );
}
function Quick({ x, s, add, act, inspect, size }) {
  const [val, V] = use(size || ""),
    option = pie ? x.options[0] : val;
  return (
    <>
      <div className="row">
        {!pie && (
          <select
            aria-label={x.name + " size"}
            value={option}
            onChange={(e) => V(e.target.value)}
          >
            <option value="">US size</option>
            {x.options.map((o) => (
              <option key={o} disabled={!stock(s, x, o)} value={o}>
                {o}
              </option>
            ))}
          </select>
        )}
        <button
          className="add dark"
          disabled={!option || !stock(s, x, option)}
          onClick={() => add(row(x, option))}
        >
          {option && !stock(s, x, option)
            ? "Sold out"
            : pie && x.category === "Pizza"
              ? "Add 12″"
              : "Add +"}
        </button>
        {pie && x.category === "Pizza" && (
          <button onClick={() => inspect(x.id)}>Customize</button>
        )}
      </div>
      {!pie && (
        <div className="row">
          <button
            aria-pressed={s.fav.includes(x.id)}
            onClick={() => act("fav", { id: x.id })}
          >
            {s.fav.includes(x.id) ? "♥ Saved" : "♡ Save"}
          </button>
          <button
            aria-pressed={s.compare.includes(x.id)}
            onClick={() => act("compare", { id: x.id })}
          >
            Compare
          </button>
        </div>
      )}
    </>
  );
}
function Detail({ p, s, add, links }) {
  const [frame, G] = use(0),
    [o, O] = use(p.options[0]),
    [z, Z] = use(false),
    [c, C] = use("Classic"),
    [a, A] = use(p.id === 7 ? "BBQ" : "Tomato"),
    [t, T] = use(baseToppings(p)),
    r = row(p, o, c, a, t),
    qty = stock(s, p, o);
  return (
    <>
      <button className="pic" aria-label="Toggle zoom" onClick={() => Z(!z)}>
        {frame ? (
          <img
            alt="Motion 01 collection"
            style={{ width: "100%", transform: z ? "scale(1.5)" : "none" }}
            src={frame === 1 ? "studio0.webp" : "studio7.webp"}
          />
        ) : (
          <Photo p={p} zoom={z} />
        )}
      </button>
      {!pie &&
        p.id === 1 &&
        ["Product", "Pair", "In motion"].map((x, i) => (
          <button
            key={x}
            aria-pressed={i === frame}
            onClick={() => {
              Z(false);
              G(i);
            }}
          >
            {x}
          </button>
        ))}
      <h3>
        {p.name} · {money(r.unit)}
      </h3>
      <p>{p.detail} · Tap image to zoom</p>
      <Pick
        name={pie ? "Serving" : "US size"}
        items={p.options}
        value={o}
        set={O}
      />
      {p.category === "Pizza" && (
        <>
          <Pick
            name="Crust"
            items={["Classic", "Thin", "Stuffed"]}
            value={c}
            set={C}
          />
          <Pick
            name="Sauce"
            items={["Tomato", "Garlic", "BBQ"]}
            value={a}
            set={A}
          />
          <p>Stuffed +$2.50 · Extra toppings +$1.25 each</p>
          <div className="row">
            {toppings(p).map((v) => (
              <label key={v}>
                <input
                  type="checkbox"
                  checked={t.includes(v)}
                  onChange={() =>
                    T(t.includes(v) ? t.filter((x) => x !== v) : [...t, v])
                  }
                />
                {v}
              </label>
            ))}
          </div>
        </>
      )}
      <p>{qty} available</p>
      <button className="dark" disabled={!qty} onClick={() => add(r)}>
        Add · {money(r.unit)}
      </button>
      {p.category === "Pizza" && (
        <button onClick={() => add(r, row(product(5)), row(product(9)))}>
          Meal combo · tea + tiramisu · {money(r.unit + 1200)}
        </button>
      )}
      <h3>More to explore</h3>
      {links(
        list
          .filter((x) => x.id !== p.id && x.category === p.category)
          .slice(0, 4)
          .map((x) => x.id),
      )}
    </>
  );
}
function Reserve({ s, act, edit, B }) {
  const old = s.book.find((x) => x.id === edit),
    all = times(s),
    [n, N] = use(old?.n || 2),
    [time, H] = use(old?.time || all[0]),
    [table, U] = use(old?.table ?? -1);
  useEffect(() => {
    if (edit && !old) B("");
  }, [edit, old]);
  const day = (t) =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Chicago" }).format(
      new Date(t),
    );
  const free = available(s, time, n, edit),
    wait = !free.includes(true);
  return (
    <>
      <h3>Dining room · Dallas</h3>
      <p>
        90-minute seating · Large tables have sample holds at half past the
        hour.
      </p>
      <Pick
        name="Guests"
        value={n}
        set={(x) => {
          N(+x);
          U(-1);
        }}
        items={[1, 2, 3, 4, 5, 6, 7, 8]}
      />
      <Pick
        name="Date"
        items={[...new Set(all.map(day))]}
        value={day(time)}
        set={(v) => H(all.find((t) => day(t) === v))}
      />
      <label>
        Seating
        <select value={time} onChange={(e) => H(e.target.value)}>
          {all
            .filter((t) => day(t) === day(time))
            .map((t) => (
              <option key={t} value={t}>
                {date(t)}
              </option>
            ))}
        </select>
      </label>
      <section>
        Window side
        <div className="floor">
          {tables.map((cap, i) => (
            <button
              key={i}
              disabled={!free[i]}
              aria-pressed={table === i}
              onClick={() => U(i)}
            >
              T{i + 1} · {cap} seats
            </button>
          ))}
        </div>
        Kitchen side
      </section>
      <button
        className="dark"
        disabled={!wait && !free[table]}
        onClick={() =>
          act(
            "book",
            {
              id: edit || uid(),
              edit: !!edit,
              n,
              time,
              table: wait ? -1 : table,
            },
            () => B(""),
          )
        }
      >
        {wait ? "Join waitlist" : edit ? "Update booking" : "Book demo table"}
      </button>
      {edit && <button onClick={() => B("")}>Stop editing</button>}
      {s.book.map((b) => (
        <section key={b.id}>
          {date(b.time)} · {b.n} guests ·{" "}
          {b.table < 0 ? "Waitlisted" : "T" + (b.table + 1)}{" "}
          <button onClick={() => B(b.id)}>Edit</button>
          <button onClick={() => act("unbook", { id: b.id }, () => B(""))}>
            Cancel booking
          </button>
        </section>
      ))}
    </>
  );
}
function Studio({ s, act, board, show, B }) {
  const [id, J] = use(1),
    p = product(id);
  const active = s.orders.filter(
      (o) => !["Returned", "Cancelled"].includes(o.status),
    ),
    top = {},
    hours = {},
    ready = active.filter((o) => o.ready);
  for (const o of active) {
    const h = new Date(o.at).toLocaleTimeString("en-US", {
      hour: "numeric",
      timeZone: "America/Chicago",
    });
    hours[h] = (hours[h] || 0) + 1;
    for (const r of o.rows) {
      const name = product(r.id).name;
      top[name] = (top[name] || 0) + r.quantity;
    }
  }
  const lead = (x) =>
    Object.entries(x)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => k + " (" + v + ")")
      .join(", ") || "—";
  return (
    <>
      <small>Operator simulation · This browser</small>
      <h3>
        {money(active.reduce((n, o) => n + o.bill.total, 0))} · {active.length}{" "}
        active or fulfilled
      </h3>
      <p>
        Customer · Alex (demo) · {s.orders.length} orders <br />
        Top items · {lead(top)} <br />
        Peak hours · {lead(hours)} Dallas <br />
        Pending events · {s.orders.filter((o) => o.sync === "Pending").length}
      </p>
      {pie && (
        <>
          <p>
            Average time to ready ·{" "}
            {ready.length
              ? Math.round(
                  ready.reduce(
                    (n, o) => n + (Date.parse(o.ready) - Date.parse(o.at)),
                    0,
                  ) /
                    ready.length /
                    1000,
                ) + " sec"
              : "—"}
          </p>
          <button
            onClick={() => {
              B("");
              show("Reservations");
            }}
          >
            Reservations ({s.book.length})
          </button>
          <Pick
            name="Last service hour · Dallas (includes :30 where available)"
            items={[19, 20, 21]}
            value={s.close}
            set={(value) => act("hours", { value: +value })}
          />
        </>
      )}
      <button
        onClick={() =>
          download(
            "orders.csv",
            [
              "order,utc,status,total_cents,handoff",
              ...s.orders.map((o) =>
                [o.id, o.at, o.status, o.bill.total, o.sync].join(","),
              ),
            ].join("\n"),
          )
        }
      >
        Export CSV
      </button>
      <button onClick={() => act("deal")}>
        SAVE10 · {s.deal ? "On" : "Off"}
      </button>
      <details>
        <summary>Catalog & inventory</summary>
        <Pick
          name="Product"
          value={p.name}
          items={list.map((p) => p.name)}
          set={(v) => J(list.find((p) => p.name === v).id)}
        />
        <button onClick={() => act("hidden", { id })}>
          {s.hidden.includes(id) ? "Enable" : "Pause sales"}
        </button>
        {!s.hidden.includes(id) &&
          p.options.map((option) => (
            <p key={option}>
              {option} · {stock(s, p, option)}{" "}
              {stock(s, p, option) < 3 ? "Low stock" : ""}{" "}
              <button onClick={() => act("stock", { id, option, value: 0 })}>
                Sell out
              </button>
              <button onClick={() => act("stock", { id, option, value: 20 })}>
                Restock 20
              </button>
            </p>
          ))}
      </details>
      <details>
        <summary>Activity log</summary>
        {s.log.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </details>
      <h3>Order queue</h3>
      {board}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
