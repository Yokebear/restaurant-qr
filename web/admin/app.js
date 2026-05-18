import { authFetch, ensureAuth, logout } from "../shared/auth.js";

const tabs = document.querySelectorAll("nav button[data-tab]");
tabs.forEach(btn => {
  btn.addEventListener("click", () => {
    tabs.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".tab").forEach(t => (t.hidden = true));
    document.getElementById(`tab-${btn.dataset.tab}`).hidden = false;
    if (btn.dataset.tab === "orders")    loadOrders();
    if (btn.dataset.tab === "menu")      loadMenu();
    if (btn.dataset.tab === "qr")        loadQRCodes();
    if (btn.dataset.tab === "analytics") loadAnalytics();
  });
});

document.getElementById("logout-btn")?.addEventListener("click", logout);

// ---------- Orders tab ----------
async function loadOrders() {
  const res = await authFetch("/admin/orders");
  const orders = await res.json();
  const html = `
    <table>
      <thead><tr>
        <th>ID</th><th>Table</th><th>Status</th><th>Total</th><th>Created</th>
      </tr></thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td>#${o.id}</td>
            <td>${o.table_number}</td>
            <td>${o.status}</td>
            <td>${o.total_price} THB</td>
            <td>${new Date(o.created_at).toLocaleString()}</td>
          </tr>`).join("")}
      </tbody>
    </table>`;
  document.getElementById("tab-orders").innerHTML = html;
}

// ---------- Menu tab ----------
let categoriesCache = [];

async function loadMenu() {
  const [itemsRes, catsRes] = await Promise.all([
    authFetch("/admin/menu"),
    authFetch("/admin/categories"),
  ]);
  const items = await itemsRes.json();
  categoriesCache = await catsRes.json();

  const wrap = document.getElementById("menu-table-wrap");
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>ID</th><th>Name</th><th>Category</th><th>Price</th>
        <th>Available</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${items.map(i => `
          <tr data-id="${i.id}">
            <td>${i.id}</td>
            <td>${escapeHtml(i.name)}</td>
            <td>${escapeHtml(i.category_name)}</td>
            <td>${i.price} THB</td>
            <td>
              <input type="checkbox" class="avail-toggle" ${i.is_available ? "checked" : ""} />
            </td>
            <td>
              <button class="row-btn edit-btn">Edit</button>
              <button class="row-btn danger delete-btn">Delete</button>
            </td>
          </tr>`).join("")}
      </tbody>
    </table>`;

  // Wire row controls. We re-bind each call because innerHTML wipes listeners.
  wrap.querySelectorAll("tr[data-id]").forEach(row => {
    const id = Number(row.dataset.id);
    const item = items.find(i => i.id === id);
    row.querySelector(".edit-btn").addEventListener("click", () => openEditModal(item));
    row.querySelector(".delete-btn").addEventListener("click", () => deleteItem(item));
    row.querySelector(".avail-toggle").addEventListener("change", e => toggleAvailable(item, e.target.checked));
  });
}

async function deleteItem(item) {
  if (!confirm(`Delete "${item.name}"?`)) return;
  const res = await authFetch(`/admin/menu/${item.id}`, { method: "DELETE" });
  if (!res.ok) {
    alert("Delete failed");
    return;
  }
  loadMenu();
}

async function toggleAvailable(item, available) {
  // PUT requires the full item, so we resend the existing fields with the
  // new availability flag.
  const res = await authFetch(`/admin/menu/${item.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: item.name,
      price: item.price,
      category_id: item.category_id,
      image_url: item.image_url,
      is_available: available,
    }),
  });
  if (!res.ok) {
    alert("Update failed");
    loadMenu(); // reload to re-sync the checkbox
  }
}

// ---------- Modal (add / edit) ----------
const modal = document.getElementById("menu-modal");
const form = document.getElementById("menu-form");
const modalTitle = document.getElementById("modal-title");
const modalError = document.getElementById("modal-error");

document.getElementById("add-item-btn").addEventListener("click", () => openAddModal());
document.getElementById("modal-cancel").addEventListener("click", () => closeModal());
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });

function fillCategorySelect(selectedId) {
  const select = form.elements.category_id;
  select.innerHTML = categoriesCache
    .map(c => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.name)}</option>`)
    .join("");
}

function openAddModal() {
  modalTitle.textContent = "Add Menu Item";
  modalError.textContent = "";
  form.reset();
  form.elements.id.value = "";
  fillCategorySelect();
  form.elements.is_available.checked = true;
  modal.hidden = false;
  form.elements.name.focus();
}

function openEditModal(item) {
  modalTitle.textContent = `Edit "${item.name}"`;
  modalError.textContent = "";
  form.elements.id.value = item.id;
  form.elements.name.value = item.name;
  form.elements.price.value = item.price;
  form.elements.image_url.value = item.image_url || "";
  form.elements.is_available.checked = !!item.is_available;
  fillCategorySelect(item.category_id);
  modal.hidden = false;
  form.elements.name.focus();
}

function closeModal() {
  modal.hidden = true;
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  modalError.textContent = "";
  const id = form.elements.id.value;
  const payload = {
    name: form.elements.name.value.trim(),
    price: Number(form.elements.price.value),
    category_id: Number(form.elements.category_id.value),
    image_url: form.elements.image_url.value.trim() || null,
    is_available: form.elements.is_available.checked,
  };

  const path = id ? `/admin/menu/${id}` : "/admin/menu";
  const method = id ? "PUT" : "POST";
  const res = await authFetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    modalError.textContent = "Save failed — check the values and try again.";
    return;
  }
  closeModal();
  loadMenu();
});

// ---------- QR Codes tab ----------
async function loadQRCodes() {
  const baseInput = document.getElementById("qr-base");
  const grid = document.getElementById("qr-grid");
  grid.innerHTML = "<p>Generating QR codes...</p>";

  const tablesRes = await authFetch("/admin/tables");
  const tables = await tablesRes.json();

  const base = baseInput.value.trim();
  const baseQuery = base ? `?base=${encodeURIComponent(base)}` : "";

  // Fetch all QRs in parallel, but the server still hits MySQL once per call —
  // fine for a small restaurant (rarely more than 30 tables).
  const qrs = await Promise.all(tables.map(async t => {
    const res = await authFetch(`/admin/tables/${t.id}/qr${baseQuery}`);
    return { ...t, ...(await res.json()) };
  }));

  grid.innerHTML = qrs.map(q => `
    <div class="qr-card">
      <h3>Table ${q.table_number}</h3>
      <img src="${q.data_url}" alt="QR for table ${q.table_number}" />
      <div class="url">${escapeHtml(q.url)}</div>
      <a href="${q.data_url}" download="table-${q.table_number}-qr.png">Download PNG</a>
    </div>
  `).join("");
}

document.getElementById("qr-refresh").addEventListener("click", loadQRCodes);
document.getElementById("qr-print").addEventListener("click", () => window.print());

// ---------- Analytics tab ----------
async function loadAnalytics() {
  const res = await authFetch("/admin/analytics");
  const a = await res.json();
  document.getElementById("analytics-summary").innerHTML = `
    <div class="summary-cards">
      <div class="card"><div>Total Revenue</div><div class="value">${a.total_revenue.toFixed(2)} THB</div></div>
      <div class="card"><div>Orders</div><div class="value">${a.orders_count}</div></div>
      <div class="card"><div>Top Item</div><div class="value">${a.top_items[0]?.item_name || "—"}</div></div>
    </div>`;

  Plotly.newPlot("analytics-chart", [{
    type: "bar",
    x: a.by_category.map(c => c.category_name),
    y: a.by_category.map(c => c.line_total),
  }], {
    title: "Revenue by Category",
    margin: { t: 40 },
  });
}

// ---------- helpers ----------
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function start() {
  if (!ensureAuth({ requiredRole: "admin" })) {
    window.addEventListener("auth:login", start, { once: true });
    return;
  }
  document.querySelector('nav button[data-tab="orders"]').click();
}

start();
