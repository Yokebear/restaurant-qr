const API = "http://localhost:5000";

const params = new URLSearchParams(location.search);
const tableId = params.get("table") || "1";
document.getElementById("table-number").textContent = tableId;

const cart = new Map(); // menu_item_id -> {item, qty}

async function loadMenu() {
  const res = await fetch(`${API}/menu`);
  const items = await res.json();

  const byCategory = {};
  for (const item of items) {
    (byCategory[item.category_name] ??= []).push(item);
  }

  const list = document.getElementById("menu-list");
  list.innerHTML = "";
  for (const [cat, list_items] of Object.entries(byCategory)) {
    const h = document.createElement("h2");
    h.className = "category";
    h.textContent = cat;
    list.appendChild(h);

    for (const item of list_items) {
      const row = document.createElement("div");
      row.className = "menu-item";
      row.innerHTML = `
        <div>
          <strong>${item.name}</strong>
          <div>${item.price} THB</div>
        </div>
        <button data-id="${item.id}">+ Add</button>
      `;
      row.querySelector("button").addEventListener("click", () => addToCart(item));
      list.appendChild(row);
    }
  }
}

function addToCart(item) {
  const entry = cart.get(item.id) || { item, qty: 0 };
  entry.qty += 1;
  cart.set(item.id, entry);
  renderCart();
}

function renderCart() {
  const ul = document.getElementById("cart-items");
  ul.innerHTML = "";
  let total = 0;
  for (const { item, qty } of cart.values()) {
    const li = document.createElement("li");
    li.textContent = `${item.name} x${qty} — ${item.price * qty} THB`;
    ul.appendChild(li);
    total += item.price * qty;
  }
  document.getElementById("cart-total").textContent = total.toFixed(2);
}

async function placeOrder() {
  if (cart.size === 0) return alert("Cart is empty");
  const items = Array.from(cart.values()).map(({ item, qty }) => ({
    menu_item_id: item.id,
    quantity: qty,
    notes: "",
  }));
  const res = await fetch(`${API}/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table_id: Number(tableId), items }),
  });
  const data = await res.json();
  showStatus(`Order #${data.order_id} placed — total ${data.total_price} THB`);
  cart.clear();
  renderCart();
}

function showStatus(text) {
  const bar = document.getElementById("status-bar");
  bar.textContent = text;
  bar.style.display = "block";
  setTimeout(() => (bar.style.display = "none"), 4000);
}

document.getElementById("place-order").addEventListener("click", placeOrder);
loadMenu();
