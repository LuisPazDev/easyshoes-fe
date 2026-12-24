import {
  pie,
  products,
  prefix,
  stages,
  times,
  baseToppings,
} from "./catalog.mjs";
export const product = (id) => products.find((x) => x.id === id);
export const tables = [2, 2, 4, 4, 6, 8];
export const initial = () => ({
  rev: 0,
  orders: [],
  cart: [],
  stock: {},
  hidden: [],
  fav: [],
  compare: [],
  recent: [],
  book: [],
  close: 21,
  deal: true,
  address: "Home · Demo TX",
  preference: "Standard",
  log: [],
});
export const stock = (s, p, o) =>
  s.hidden.includes(p.id)
    ? 0
    : (s.stock[p.id + ":" + o] ?? (pie ? 30 : p.id % 7 === 0 ? 2 : 10));
export const key = (r) => [r.id, r.option, r.recipe].join(":");
export const toppings = (p) => [
  ...new Set([
    ...baseToppings(p),
    "olives",
    "peppers",
    "mushrooms",
    "basil",
    "pepperoni",
  ]),
];
export function row(
  p,
  option = p.options[0],
  crust = "Classic",
  sauce = p.id === 7 ? "BBQ" : "Tomato",
  selected = baseToppings(p),
) {
  const custom = p.category === "Pizza";
  const extra = selected.filter((t) => !baseToppings(p).includes(t)).length;
  return {
    id: p.id,
    option,
    quantity: 1,
    recipe: custom ? [crust, sauce, ...selected.sort()].join(" · ") : "",
    unit:
      p.price +
      (option === "16″" ? 450 : 0) +
      (custom ? (crust === "Stuffed" ? 250 : 0) + extra * 125 : 0),
  };
}
function check(condition, msg = "Invalid selection") {
  if (!condition) throw Error(msg);
}
export function verify(s, rows) {
  check(Array.isArray(rows) && rows.length <= 50);
  let counts = {};
  for (let r of rows) {
    const p = product(r.id);
    check(
      p?.options.includes(r.option) &&
        Number.isInteger(r.quantity) &&
        r.quantity >= 1 &&
        r.quantity <= 12,
      "Choose a valid option and quantity (1–12).",
    );
    const [crust, sauce, ...add] = r.recipe.split(" · ");
    if (p.category === "Pizza")
      check(
        ["Classic", "Thin", "Stuffed"].includes(crust) &&
          ["Tomato", "BBQ", "Garlic"].includes(sauce) &&
          new Set(add).size === add.length &&
          add.every((x) => toppings(p).includes(x)),
      );
    const v = row(p, r.option, crust, sauce, add);
    check(
      v.recipe === r.recipe && v.unit === r.unit,
      "Price changed. Remove this item and try again.",
    );
    let k = r.id + ":" + r.option;
    counts[k] = (counts[k] || 0) + r.quantity;
    check(
      counts[k] <= stock(s, p, r.option),
      p.name + " · availability changed. Reduce quantity or remove.",
    );
  }
}
export function quote(rows, code = "", method = "Standard", tip = 0) {
  const subtotal = rows.reduce((v, r) => v + r.unit * r.quantity, 0);
  const discount = code === "SAVE10" ? Math.round(subtotal * 0.1) : 0;
  const fee = method === "Express" ? 1200 : method === "Delivery" ? 500 : 0;
  const tax = Math.round(
    (subtotal - discount) * (pie ? 0.04 : method === "Standard" ? 0 : 0.0825),
  );
  const gratuity = Math.round((subtotal * tip) / 100);
  return {
    subtotal,
    discount,
    fee,
    tax,
    gratuity,
    total: subtotal - discount + tax + fee + gratuity,
  };
}
export function available(s, time, n, id) {
  return tables.map(
    (cap, i) =>
      cap >= n &&
      !(i >= 4 && time?.includes(":30:")) &&
      !s.book.some(
        (b) =>
          b.id !== id &&
          b.table === i &&
          Math.abs(Date.parse(time) - Date.parse(b.time)) < 5400000,
      ),
  );
}
export const openTimes = (s) =>
  times(s).filter(
    (t) => !s.orders.some((o) => o.time === t && o.status !== "Cancelled"),
  );
const adjust = (s, rows, sign) =>
  rows.forEach((r) => {
    const k = r.id + ":" + r.option;
    s.stock[k] =
      (s.stock[k] ?? (pie ? 30 : r.id % 7 === 0 ? 2 : 10)) + sign * r.quantity;
  });
export function change(state, a) {
  const s = structuredClone(state),
    { type, id, value } = a;
  const o = s.orders.find((x) => x.id === id),
    p = product(id);
  if (type === "checkout" && o) return state;
  check(a.rev === s.rev, "Another tab changed the demo. Review and retry.");
  const at = new Date().toISOString();
  switch (type) {
    case "add":
      for (const r of a.rows) {
        let old = s.cart.find((x) => key(x) === key(r));
        if (old) old.quantity += r.quantity;
        else s.cart.push({ ...r });
      }
      verify(s, s.cart);
      break;
    case "minus": {
      const item = s.cart.find((r) => key(r) === value);
      check(item.quantity > 1);
      item.quantity--;
      break;
    }
    case "remove":
      s.cart = s.cart.filter((r) => key(r) !== value);
      break;
    case "checkout": {
      check(/^[a-f0-9-]{36}$/.test(id) && s.cart.length > 0);
      verify(s, s.cart);
      check(
        !a.code || (s.deal && a.code === "SAVE10"),
        "Check your promo code.",
      );
      check(
        (pie ? ["Pickup", "Delivery"] : ["Standard", "Express"]).includes(
          a.method,
        ) &&
          [0, 10, 15, 20].includes(a.tip) &&
          (pie || !a.tip),
      );
      if (pie)
        check(
          openTimes(s).includes(a.time),
          "Time unavailable. Choose another slot.",
        );
      const bill = quote(s.cart, a.code, a.method, a.tip);
      check(a.total === bill.total, "Review total.");
      adjust(s, s.cart, -1);
      const event = {
        event_id: prefix + "-E-" + id,
        order_id: prefix + (pie ? "-" : "-O-") + id,
        customer_id: prefix + (pie ? "-DEMO-01" : "-DEMO-001"),
        occurred_at: at,
        currency: "USD",
        total_cents: bill.total,
        fee_cents: bill.fee,
        tax_cents: bill.tax,
        items: s.cart.map((r) => ({
          sku: pie
            ? "PZ-" +
              r.id +
              "-" +
              (r.option === "Regular" ? "REG" : r.option.slice(0, 2))
            : "ES-" + String(r.id).padStart(2, "0") + "-US" + r.option,
          quantity: r.quantity,
          unit_cents: r.unit,
          recipe: r.recipe,
        })),
        ...bill,
      };
      s.orders.unshift({
        id,
        at,
        event,
        rows: s.cart,
        bill,
        status: stages[0],
        method: a.method,
        address: s.address,
        time: pie ? a.time : null,
        sync: a.fail ? "Pending" : "Synced",
        delay: 0,
      });
      s.cart = [];
      break;
    }
    case "next": {
      const i = stages.indexOf(o.status);
      check(i >= 0 && i + 1 < stages.length);
      o.status = stages[i + 1];
      if (o.status === "Ready") o.ready = at;
      if (o.status === "Returned") adjust(s, o.rows, 1);
      break;
    }
    case "cancel":
      check(stages.slice(0, pie ? 4 : 2).includes(o.status));
      o.status = "Cancelled";
      o.sync = "Voided";
      adjust(s, o.rows, 1);
      break;
    case "priority":
      o.priority = !o.priority;
      break;
    case "delay":
      o.delay += 10;
      break;
    case "retry":
      check(o.status !== "Cancelled");
      if (o.sync === "Synced") return state;
      o.sync = "Synced";
      break;
    case "book": {
      check(
        !!a.edit === s.book.some((b) => b.id === id),
        "Booking changed. Reopen reservations.",
      );
      check(
        times(s).includes(a.time) &&
          Number.isInteger(a.n) &&
          a.n >= 1 &&
          a.n <= 8 &&
          /^[a-f0-9-]{36}$/.test(id),
      );
      check(
        !s.book.some(
          (b) =>
            b.id !== id &&
            Math.abs(Date.parse(a.time) - Date.parse(b.time)) < 5400000,
        ),
        "You already have a booking within 90 minutes. Edit it instead.",
      );
      let free = available(s, a.time, a.n, id);
      check(
        a.table === -1
          ? !free.includes(true)
          : Number.isInteger(a.table) && free[a.table],
        "Please select an available table.",
      );
      s.book = [
        { id, n: a.n, time: a.time, table: a.table },
        ...s.book.filter((b) => b.id !== id),
      ];
      break;
    }
    case "unbook":
      s.book = s.book.filter((b) => b.id !== id);
      break;
    case "stock":
      check(
        p.options.includes(a.option) &&
          Number.isInteger(value) &&
          value >= 0 &&
          value <= 999,
      );
      s.stock[id + ":" + a.option] = value;
      break;
    case "hidden":
    case "fav":
    case "compare":
      check(p);
      s[type] = s[type].includes(id)
        ? s[type].filter((x) => x !== id)
        : [id, ...s[type]];
      check(
        s.compare.length <= 3,
        "Compare up to three. Remove a selection first.",
      );
      break;
    case "recent":
      check(p);
      s.recent = [id, ...s.recent.filter((x) => x !== id)].slice(0, 6);
      break;
    case "address":
      check(["Home · Demo TX", "Office · Demo TX"].includes(value));
      s.address = value;
      break;
    case "preference":
      check(["Standard", "Express"].includes(value));
      s.preference = value;
      break;
    case "deal":
      s.deal = !s.deal;
      break;
    case "hours":
      check([19, 20, 21].includes(value));
      s.close = value;
      break;
    default:
      throw Error("Unknown action");
  }
  s.rev++;
  s.log = [at + " · " + type + " " + (id ?? ""), ...s.log].slice(0, 100);
  return s;
}
