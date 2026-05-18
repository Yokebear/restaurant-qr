import { authFetch, ensureAuth, logout } from "../shared/auth.js";

// Local cache of active orders, keyed by order_id. The kitchen UI is rendered
// from this map. We poll the backend every 5 seconds to keep it in sync.
const orders = new Map();

function render() {
  const grid = document.getElementById("orders-grid");
  grid.innerHTML = "";

  const active = Array.from(orders.values())
    .filter(o => ["pending", "cooking", "served"].includes(o.status))
    .sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));

  if (active.length === 0) {
    grid.innerHTML = "<p>No active orders.</p>";
    return;
  }

  for (const o of active) {
    const card = document.createElement("div");
    card.className = `order-card ${o.status}`;
    card.innerHTML = `
      <h2>Order #${o.id}</h2>
      <div class="table">Table ${o.table_number} · ${o.status}</div>
      <p>${o.total_price} THB</p>
      <div class="actions">
        <button class="btn-cook"  data-id="${o.id}" data-s="cooking">Cooking</button>
        <button class="btn-serve" data-id="${o.id}" data-s="served">Served</button>
        <button class="btn-paid"  data-id="${o.id}" data-s="paid">Paid</button>
      </div>
    `;
    card.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => updateStatus(btn.dataset.id, btn.dataset.s));
    });
    grid.appendChild(card);
  }
}

async function updateStatus(orderId, status) {
  await authFetch(`/order/${orderId}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  // Optimistic local patch — the next poll will reconcile.
  if (status === "paid" || status === "cancelled") {
    orders.delete(Number(orderId));
  } else {
    const o = orders.get(Number(orderId));
    if (o) o.status = status;
  }
  render();
}

async function loadFromAPI() {
  const res = await authFetch("/admin/orders");
  const list = await res.json();
  orders.clear();
  for (const o of list) {
    if (["pending", "cooking", "served"].includes(o.status)) {
      orders.set(o.id, o);
    }
  }
  render();
}

document.getElementById("logout-btn")?.addEventListener("click", logout);

let pollTimer = null;
function start() {
  if (!ensureAuth()) {
    window.addEventListener("auth:login", start, { once: true });
    return;
  }
  loadFromAPI();
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(loadFromAPI, 5000);
}

start();
