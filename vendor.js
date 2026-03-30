// Vendor dashboard logic:
// Syncs live orders, manages menu items, and saves vendor profile settings.

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getDatabase,
  get,
  onValue,
  ref,
  remove,
  set,
  update
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

const DEFAULT_MENU = [
  { id: "1", name: "Poe / Hot Bread Shawarma", emoji: "POE", price: 80, category: "Classic Shawarma", veg: false, desc: "Goan poe bread filled with juicy grilled chicken shawarma and house sauces.", available: true },
  { id: "2", name: "Normal Shawarma", emoji: "SW", price: 80, category: "Classic Shawarma", veg: false, desc: "Our signature chicken shawarma wrap with fresh vegetables and creamy garlic sauce.", available: true },
  { id: "3", name: "Spicy Shawarma", emoji: "SP", price: 90, category: "Classic Shawarma", veg: false, desc: "Chicken shawarma wrap finished with extra spice and bold homemade sauce.", available: true },
  { id: "4", name: "Peri Peri Shawarma", emoji: "PP", price: 100, category: "Classic Shawarma", veg: false, desc: "Freshly grilled peri peri chicken shawarma wrap with a fiery kick.", available: true },
  { id: "5", name: "BBQ Shawarma", emoji: "BBQ", price: 100, category: "Classic Shawarma", veg: false, desc: "Smoky BBQ chicken shawarma with crunchy veggies and rich sauce.", available: true },
  { id: "6", name: "Only Chicken Shawarma", emoji: "CHK", price: 100, category: "Classic Shawarma", veg: false, desc: "Protein-packed shawarma loaded with grilled chicken and sauces, no salad filling.", available: true },
  { id: "7", name: "Cheese Shawarma", emoji: "CHZ", price: 100, category: "Classic Shawarma", veg: false, desc: "Classic chicken shawarma wrap layered with melty cheese.", available: true },
  { id: "8", name: "Jalapeno Shawarma", emoji: "JAL", price: 110, category: "Classic Shawarma", veg: false, desc: "Chicken shawarma wrap with jalapenos for extra crunch and heat.", available: true },
  { id: "9", name: "Open Plate Shawarma", emoji: "PLT", price: 130, category: "Open Plate", veg: false, desc: "Open shawarma plate with grilled chicken, veggies, fries, and signature sauces.", available: true },
  { id: "10", name: "Open Plate Shawarma BBQ / Peri Peri", emoji: "OP", price: 150, category: "Open Plate", veg: false, desc: "Loaded open plate shawarma with your choice of BBQ or peri peri flavor.", available: true },
  { id: "11", name: "Paneer Shawarma", emoji: "VEG", price: 80, category: "Veg Shawarma", veg: true, desc: "Fresh paneer shawarma wrap with authentic spices and creamy sauces.", available: true },
  { id: "12", name: "Paneer Cheese Shawarma", emoji: "PC", price: 100, category: "Veg Shawarma", veg: true, desc: "Paneer shawarma wrap upgraded with melted cheese and fresh fillings.", available: true },
  { id: "13", name: "French Fries", emoji: "FRY", price: 90, category: "Sides", veg: true, desc: "Hot crispy fries served fresh for takeaway.", available: true },
  { id: "14", name: "Peri Peri French Fries", emoji: "PFR", price: 100, category: "Sides", veg: true, desc: "Crispy fries tossed in our spicy peri peri seasoning.", available: true },
  { id: "15", name: "Cup Shawarma", emoji: "CUP", price: 100, category: "Special Shawarma", veg: false, desc: "Layered cup shawarma with grilled chicken, fries, veggies, and sauces.", available: true },
  { id: "16", name: "Cup Shawarma BBQ / Peri Peri", emoji: "CS", price: 110, category: "Special Shawarma", veg: false, desc: "Special cup shawarma with a BBQ or peri peri flavor finish.", available: true }
];

const DEFAULT_PROFILE = {
  contentVersion: "goenkara-v1",
  cartName: "Goenkara Food Cart",
  location: "Near Guirim Cross, Bardez, Guirim, Mapusa, Goa 403507",
  upiId: "update-your-upi@bank",
  autoExpireMinutes: 10,
  instagramUrl: "https://www.instagram.com/goenkaraa/",
  address: "Near Guirim Cross, Bardez, Guirim, Mapusa, Goa 403507"
};

const FIREBASE_CONFIG = window.FIREBASE_CONFIG || {
  apiKey: "REPLACE_WITH_YOUR_API_KEY",
  authDomain: "REPLACE_WITH_YOUR_AUTH_DOMAIN",
  databaseURL: "REPLACE_WITH_YOUR_DATABASE_URL",
  projectId: "REPLACE_WITH_YOUR_PROJECT_ID",
  storageBucket: "REPLACE_WITH_YOUR_STORAGE_BUCKET",
  messagingSenderId: "REPLACE_WITH_YOUR_MESSAGING_SENDER_ID",
  appId: "REPLACE_WITH_YOUR_APP_ID"
};

const REQUIRED_FIREBASE_KEYS = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
const VENDOR_ID = "goenkara-food-cart";

let MENU = DEFAULT_MENU.map((item) => ({ ...item }));
let ORDERS = [];
let profile = { ...DEFAULT_PROFILE };
let filterStatus = "all";
let editingItemId = null;
let db = null;
let isFirebaseReady = false;
let toastTimer;

function hasUsableFirebaseConfig(config) {
  return REQUIRED_FIREBASE_KEYS.every((key) => {
    const value = config[key];
    return typeof value === "string" && value.trim() && !value.includes("REPLACE_WITH_YOUR");
  });
}

function showTab(tab) {
  ["ordersTab", "menuTab", "settingsTab"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });

  document.querySelectorAll(".nav-item").forEach((el, index) => {
    el.classList.toggle("active", ["orders", "menu", "settings"][index] === tab);
  });

  const map = {
    orders: { el: "ordersTab", title: "Live Orders", showAction: false },
    menu: { el: "menuTab", title: "Menu Management", showAction: true },
    settings: { el: "settingsTab", title: "Settings", showAction: false }
  };

  const next = map[tab];
  document.getElementById(next.el).classList.add("active");
  document.getElementById("topbarTitle").textContent = next.title;
  document.getElementById("topbarAction").style.display = next.showAction ? "" : "none";
}

function filterOrders(status, el) {
  filterStatus = status;
  document.querySelectorAll(".f-tab").forEach((node) => node.classList.remove("active"));
  if (el) el.classList.add("active");
  renderOrders();
}

function renderOrders() {
  const filtered = filterStatus === "all" ? ORDERS : ORDERS.filter((order) => order.status === filterStatus);
  const list = document.getElementById("ordersList");

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><span class="big-emoji">📋</span><h3>No orders here</h3><p>Orders will appear in real-time</p></div>`;
    return;
  }

  list.innerHTML = filtered.map((order) => renderOrderCard(order)).join("");
}

function renderOrderCard(order) {
  const statusMap = {
    pending_payment: { label: "Pending Payment", cls: "s-pending" },
    paid: { label: "Paid", cls: "s-paid" },
    preparing: { label: "Preparing", cls: "s-preparing" },
    ready: { label: "Ready", cls: "s-ready" },
    completed: { label: "Completed", cls: "s-completed" },
    cancelled: { label: "Cancelled", cls: "s-cancelled" }
  };

  const st = statusMap[order.status] || statusMap.pending_payment;
  const timeStr = new Date(order.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const itemsStr = (order.items || []).map((item) => `${item.name} ×${item.qty}`).join(", ");
  const paymentNote = order.paymentStatus === "submitted" ? '<div style="font-size:12px;color:var(--warning);margin-bottom:10px">Customer marked payment as done.</div>' : "";

  let actions = "";
  if (order.status === "pending_payment") {
    actions = `<button class="act-btn act-confirm" onclick="updateOrderStatus('${order.id}','paid')">Confirm Payment</button>
               <button class="act-btn act-cancel" onclick="updateOrderStatus('${order.id}','cancelled')">Cancel</button>`;
  } else if (order.status === "paid") {
    actions = `<button class="act-btn act-preparing" onclick="updateOrderStatus('${order.id}','preparing')">Start Preparing</button>`;
  } else if (order.status === "preparing") {
    actions = `<button class="act-btn act-ready" onclick="updateOrderStatus('${order.id}','ready')">Mark Ready</button>`;
  } else if (order.status === "ready") {
    actions = `<button class="act-btn act-complete" onclick="updateOrderStatus('${order.id}','completed')">Complete</button>`;
  }

  return `<div class="order-card" id="order-${order.id}">
    <div class="order-head">
      <div>
        <div class="order-id">#${order.publicId || order.id} · ${timeStr}</div>
        <div class="order-name">${order.customerName || "Guest"}</div>
      </div>
      <div class="status-pill ${st.cls}">${st.label}</div>
    </div>
    ${paymentNote}
    <div class="order-items">${itemsStr || "No items"}</div>
    <div class="order-footer">
      <div class="order-total">₹${order.totalAmount || 0}</div>
      <div class="order-actions">${actions}</div>
    </div>
  </div>`;
}

async function updateOrderStatus(orderId, newStatus) {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  try {
    const updatesMap = {
      status: newStatus,
      updatedAt: Date.now()
    };
    if (newStatus === "paid") {
      updatesMap.paymentStatus = "paid";
    }
    await update(ref(db, `vendors/${VENDOR_ID}/orders/${orderId}`), updatesMap);
    const messages = {
      paid: "Payment confirmed",
      preparing: "Started preparing",
      ready: "Order marked ready",
      completed: "Order completed",
      cancelled: "Order cancelled"
    };
    showToast(messages[newStatus] || "Status updated", newStatus === "cancelled" ? "error" : "success");
  } catch (error) {
    console.error(error);
    showToast("Could not update order", "error");
  }
}

async function clearCompleted() {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  const removable = ORDERS.filter((order) => ["completed", "cancelled"].includes(order.status));
  if (!removable.length) {
    showToast("No completed orders to clear", "");
    return;
  }

  try {
    await Promise.all(removable.map((order) => remove(ref(db, `vendors/${VENDOR_ID}/orders/${order.id}`))));
    showToast("Cleared completed orders", "success");
  } catch (error) {
    console.error(error);
    showToast("Could not clear orders", "error");
  }
}

function updateStats() {
  const activeOrders = ORDERS.filter((order) => order.status !== "cancelled");
  const paidOrders = ORDERS.filter((order) => ["paid", "preparing", "ready", "completed"].includes(order.status));
  const revenue = paidOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
  const avg = paidOrders.length ? Math.round(revenue / paidOrders.length) : 0;
  const items = paidOrders.reduce((sum, order) => sum + (order.items || []).reduce((itemSum, item) => itemSum + item.qty, 0), 0);

  document.getElementById("statTotal").textContent = ORDERS.length;
  document.getElementById("statNew").textContent = `↑ ${activeOrders.length} active`;
  document.getElementById("statRevenue").textContent = `₹${revenue}`;
  document.getElementById("statPending").textContent = ORDERS.filter((order) => order.status === "pending_payment").length;
  document.getElementById("statPreparing").textContent = ORDERS.filter((order) => order.status === "preparing").length;
  document.getElementById("sCompleted").textContent = ORDERS.filter((order) => order.status === "completed").length;
  document.getElementById("sCancelled").textContent = ORDERS.filter((order) => order.status === "cancelled").length;
  document.getElementById("sAvg").textContent = `₹${avg}`;
  document.getElementById("sItems").textContent = items;
}

function renderMenuGrid() {
  document.getElementById("menuGrid").innerHTML = MENU.map((item) => `
    <div class="menu-item-card">
      <div class="mic-head">
        <div>
          <div style="font-size:24px;margin-bottom:4px">${item.emoji || "🍽"}</div>
          <div class="mic-name">${item.name}</div>
        </div>
        <div class="mic-price">₹${item.price}</div>
      </div>
      <div class="mic-cat">${item.category} · ${item.veg ? "Veg" : "Non-veg"}</div>
      <div class="mic-footer">
        <div class="toggle-switch">
          <div class="switch ${item.available ? "on" : ""}" onclick="toggleItem('${item.id}')"></div>
          <span style="color:${item.available ? "var(--success)" : "var(--danger)"}">${item.available ? "Available" : "Off"}</span>
        </div>
        <button class="edit-btn-small" onclick="openEditModal('${item.id}')">Edit</button>
      </div>
    </div>
  `).join("");
}

async function toggleItem(id) {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  const item = MENU.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  try {
    await update(ref(db, `vendors/${VENDOR_ID}/menu/${id}`), {
      available: !item.available
    });
    showToast(`${item.name} ${item.available ? "disabled" : "enabled"}`, "success");
  } catch (error) {
    console.error(error);
    showToast("Could not update menu item", "error");
  }
}

function openAddItemModal() {
  editingItemId = null;
  document.getElementById("modalTitle").textContent = "Add Menu Item";
  document.getElementById("newName").value = "";
  document.getElementById("newPrice").value = "";
  document.getElementById("newDesc").value = "";
  document.getElementById("newEmoji").value = "SW";
  document.getElementById("newCat").value = "Classic Shawarma";
  document.getElementById("newVeg").value = "true";
  document.getElementById("addItemModal").classList.add("open");
}

function openEditModal(id) {
  const item = MENU.find((entry) => String(entry.id) === String(id));
  if (!item) return;
  editingItemId = String(id);
  document.getElementById("modalTitle").textContent = "Edit Item";
  document.getElementById("newName").value = item.name;
  document.getElementById("newPrice").value = item.price;
  document.getElementById("newDesc").value = item.desc || "";
  document.getElementById("newEmoji").value = item.emoji || "SW";
  document.getElementById("newCat").value = item.category;
  document.getElementById("newVeg").value = String(item.veg);
  document.getElementById("addItemModal").classList.add("open");
}

function closeAddItemModal() {
  document.getElementById("addItemModal").classList.remove("open");
}

async function saveItem() {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  const name = document.getElementById("newName").value.trim();
  const price = Number(document.getElementById("newPrice").value);
  if (!name || !price) {
    showToast("Name and price are required", "error");
    return;
  }

  const itemId = editingItemId || String(Date.now());
  const existing = MENU.find((item) => String(item.id) === itemId);
  const payload = {
    id: itemId,
    name,
    price,
    emoji: document.getElementById("newEmoji").value.trim().toUpperCase() || "SW",
    category: document.getElementById("newCat").value,
    desc: document.getElementById("newDesc").value.trim(),
    veg: document.getElementById("newVeg").value === "true",
    available: existing ? existing.available : true
  };

  try {
    await set(ref(db, `vendors/${VENDOR_ID}/menu/${itemId}`), payload);
    closeAddItemModal();
    showToast(editingItemId ? "Item updated" : "Item added", "success");
  } catch (error) {
    console.error(error);
    showToast("Could not save item", "error");
  }
}

function syncProfileFields() {
  document.getElementById("vendorNameDisplay").textContent = profile.cartName;
  document.getElementById("cartNameInput").value = profile.cartName;
  document.getElementById("locationInput").value = profile.location;
  document.getElementById("upiInput").value = profile.upiId;
  document.getElementById("autoExpireInput").value = profile.autoExpireMinutes;
}

async function saveCartSettings() {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  try {
    await update(ref(db, `vendors/${VENDOR_ID}/profile`), {
      cartName: document.getElementById("cartNameInput").value.trim() || DEFAULT_PROFILE.cartName,
      location: document.getElementById("locationInput").value.trim() || DEFAULT_PROFILE.location
    });
    showToast("Cart details saved", "success");
  } catch (error) {
    console.error(error);
    showToast("Could not save cart settings", "error");
  }
}

async function savePaymentSettings() {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  try {
    await update(ref(db, `vendors/${VENDOR_ID}/profile`), {
      upiId: document.getElementById("upiInput").value.trim() || DEFAULT_PROFILE.upiId,
      autoExpireMinutes: Number(document.getElementById("autoExpireInput").value) || DEFAULT_PROFILE.autoExpireMinutes
    });
    showToast("Payment settings saved", "success");
  } catch (error) {
    console.error(error);
    showToast("Could not save payment settings", "error");
  }
}

function showToast(msg, type = "") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast show ${type}`.trim();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
}

async function ensureSeedData() {
  const snapshot = await get(ref(db, `vendors/${VENDOR_ID}`));
  const existing = snapshot.val() || {};
  const updatesMap = {};
  const shouldRefreshBranding = !existing.profile || existing.profile.contentVersion !== DEFAULT_PROFILE.contentVersion;

  if (shouldRefreshBranding) {
    updatesMap[`vendors/${VENDOR_ID}/profile`] = DEFAULT_PROFILE;
  }

  if (shouldRefreshBranding || !existing.menu) {
    updatesMap[`vendors/${VENDOR_ID}/menu`] = null;
    DEFAULT_MENU.forEach((item) => {
      updatesMap[`vendors/${VENDOR_ID}/menu/${item.id}`] = item;
    });
  }

  if (Object.keys(updatesMap).length) {
    await update(ref(db), updatesMap);
  }
}

function subscribeToData() {
  onValue(ref(db, `vendors/${VENDOR_ID}/profile`), (snapshot) => {
    profile = { ...DEFAULT_PROFILE, ...(snapshot.val() || {}) };
    syncProfileFields();
  });

  onValue(ref(db, `vendors/${VENDOR_ID}/menu`), (snapshot) => {
    MENU = Object.values(snapshot.val() || {}).sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
    renderMenuGrid();
  });

  onValue(ref(db, `vendors/${VENDOR_ID}/orders`), (snapshot) => {
    const orders = snapshot.val() || {};
    ORDERS = Object.entries(orders).map(([id, order]) => ({ id, ...order })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    updateStats();
    renderOrders();
  });
}

async function initFirebase() {
  renderMenuGrid();
  renderOrders();
  updateStats();
  syncProfileFields();

  if (!hasUsableFirebaseConfig(FIREBASE_CONFIG)) {
    showToast("Add your Firebase config in both HTML files to enable live sync", "error");
    return;
  }

  const app = initializeApp(FIREBASE_CONFIG);
  db = getDatabase(app);
  isFirebaseReady = true;
  await ensureSeedData();
  subscribeToData();
}

window.showTab = showTab;
window.filterOrders = filterOrders;
window.updateOrderStatus = updateOrderStatus;
window.clearCompleted = clearCompleted;
window.toggleItem = toggleItem;
window.openAddItemModal = openAddItemModal;
window.openEditModal = openEditModal;
window.closeAddItemModal = closeAddItemModal;
window.saveItem = saveItem;
window.saveCartSettings = saveCartSettings;
window.savePaymentSettings = savePaymentSettings;

initFirebase().catch((error) => {
  console.error(error);
  showToast("Firebase could not be initialized", "error");
});


