// Customer page logic:
// Loads vendor data, manages the cart, creates orders, and tracks live order status.

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getDatabase,
  get,
  onValue,
  push,
  ref,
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

const VENDOR_ID = "goenkara-food-cart";
const ACTIVE_ORDER_STORAGE_KEY = `goenkara-active-order-${VENDOR_ID}`;
const REQUIRED_FIREBASE_KEYS = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];

let MENU = DEFAULT_MENU.map((item) => ({ ...item }));
let profile = { ...DEFAULT_PROFILE };
let cart = {};
let activeCategory = "All";
let currentOrderKey = localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
let currentOrderPublicId = null;
let currentOrderData = null;
let db = null;
let isFirebaseReady = false;
let stopOrderListener = null;
let toastTimer;

const STATUS_STEPS = [
  { key: "pending_payment", label: "Payment Pending", icon: "⏳", bg: "#FFF3E8" },
  { key: "paid", label: "Payment Confirmed", icon: "✅", bg: "#E8F9F0" },
  { key: "preparing", label: "Preparing Your Order", icon: "👨‍🍳", bg: "#FFF3E8" },
  { key: "ready", label: "Ready for Pickup!", icon: "🎉", bg: "#E8F0FF" },
  { key: "completed", label: "Order Completed", icon: "🍽", bg: "#E8F9F0" }
];

function hasUsableFirebaseConfig(config) {
  return REQUIRED_FIREBASE_KEYS.every((key) => {
    const value = config[key];
    return typeof value === "string" && value.trim() && !value.includes("REPLACE_WITH_YOUR");
  });
}

function getCategories() {
  return ["All", ...new Set(MENU.map((item) => item.category))];
}

function getMenuItem(id) {
  return MENU.find((item) => String(item.id) === String(id));
}

function sanitizeCart() {
  const nextCart = {};
  Object.entries(cart).forEach(([id, qty]) => {
    const item = getMenuItem(id);
    if (item && item.available && qty > 0) {
      nextCart[id] = qty;
    }
  });
  cart = nextCart;
}

function renderCategories() {
  const categories = getCategories();
  if (!categories.includes(activeCategory)) {
    activeCategory = "All";
  }
  document.getElementById("catsList").innerHTML = categories.map((category) =>
    `<div class="cat-chip ${category === activeCategory ? "active" : ""}" onclick="setCategory('${category.replace(/'/g, "\\'")}')">${category}</div>`
  ).join("");
}

function setCategory(category) {
  activeCategory = category;
  renderCategories();
  renderMenu();
}

function filterMenu() {
  renderMenu();
}

function renderMenu() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const filtered = MENU.filter((item) => (
    (activeCategory === "All" || item.category === activeCategory) &&
    (item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q))
  ));

  if (!filtered.length) {
    document.getElementById("menuSection").innerHTML = `<div class="empty-cart"><span class="emoji">🍽</span>No items found</div>`;
    return;
  }

  const groups = {};
  filtered.forEach((item) => {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
  });

  document.getElementById("menuSection").innerHTML = Object.entries(groups).map(([category, items]) => `
    <div class="section-title">${category}</div>
    <div class="menu-grid">
      ${items.map((item, index) => `
        <div class="menu-item ${item.available ? "" : "unavailable"}" id="item-${item.id}" style="animation-delay:${index * 0.05}s">
          <div class="item-emoji">${item.emoji || "🍽"}</div>
          <div class="item-info">
            <div class="item-name">
              <span class="veg-dot ${item.veg ? "veg" : "nonveg"}"></span>${item.name}
              ${!item.available ? '<span class="item-badge unavail">Unavailable</span>' : ""}
            </div>
            <div class="item-desc">${item.desc || ""}</div>
            <div class="item-price">₹${item.price}</div>
          </div>
          ${renderItemControl(item)}
        </div>
      `).join("")}
    </div>
    <br>
  `).join("");
}

function renderItemControl(item) {
  if (!item.available) {
    return '<div class="item-badge unavail">Off</div>';
  }

  const qty = cart[String(item.id)] || 0;
  if (qty === 0) {
    return `<button class="add-btn" onclick="addToCart('${item.id}')">+</button>`;
  }

  return `<div class="qty-control">
    <button class="qty-btn" onclick="removeFromCart('${item.id}')">−</button>
    <span class="qty-num">${qty}</span>
    <button class="qty-btn" onclick="addToCart('${item.id}')">+</button>
  </div>`;
}

function addToCart(id) {
  const item = getMenuItem(id);
  if (!item || !item.available) {
    showToast("This item is unavailable right now", "error");
    return;
  }

  cart[String(id)] = (cart[String(id)] || 0) + 1;
  updateCartUI();
  renderMenu();
  showToast("Added to your shawarma order", "success");
}

function removeFromCart(id) {
  const key = String(id);
  if (!cart[key]) return;
  cart[key] -= 1;
  if (cart[key] <= 0) delete cart[key];
  updateCartUI();
  renderMenu();
  renderCartItems();
}

function getTotal() {
  return Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = getMenuItem(id);
    return sum + (item ? item.price * qty : 0);
  }, 0);
}

function getItemCount() {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

function updateCartUI() {
  sanitizeCart();
  const total = getTotal();
  const count = getItemCount();
  document.getElementById("cartCount").textContent = count;
  const sticky = document.getElementById("stickyCart");

  if (count > 0) {
    sticky.classList.add("visible");
    document.getElementById("stickyItemCount").textContent = count;
    document.getElementById("stickyTotal").textContent = `₹${total}`;
  } else {
    sticky.classList.remove("visible");
  }
}

function openCart() {
  document.getElementById("cartOverlay").classList.add("open");
  document.getElementById("cartDrawer").classList.add("open");
  renderCartItems();
}

function closeCart() {
  document.getElementById("cartOverlay").classList.remove("open");
  document.getElementById("cartDrawer").classList.remove("open");
}

function renderCartItems() {
  const entries = Object.entries(cart);
  if (!entries.length) {
    document.getElementById("cartItems").innerHTML = `<div class="empty-cart"><span class="emoji">🛒</span>Your cart is empty</div>`;
    document.getElementById("cartTotalRow").style.display = "none";
    document.getElementById("formSection").style.display = "none";
    return;
  }

  document.getElementById("cartItems").innerHTML = entries.map(([id, qty]) => {
    const item = getMenuItem(id);
    if (!item) return "";
    return `
      <div class="cart-row">
        <span>${item.emoji || "🍽"}</span>
        <span class="cart-item-name">${item.name} × ${qty}</span>
        <span class="cart-item-price">₹${item.price * qty}</span>
        <button class="remove-btn" onclick="removeFromCart('${id}')">−</button>
      </div>`;
  }).join("");

  document.getElementById("cartTotalRow").style.display = "flex";
  document.getElementById("formSection").style.display = "block";
  document.getElementById("cartTotalAmt").textContent = `₹${getTotal()}`;
}

function buildOrderPayload() {
  const createdAt = Date.now();
  return {
    publicId: `SB${String(createdAt).slice(-6)}`,
    customerName: document.getElementById("custName").value.trim(),
    phone: document.getElementById("custPhone").value.trim(),
    items: Object.entries(cart).map(([id, qty]) => {
      const item = getMenuItem(id);
      return {
        id,
        name: item.name,
        emoji: item.emoji || "🍽",
        price: item.price,
        qty
      };
    }),
    totalAmount: getTotal(),
    status: "pending_payment",
    paymentStatus: "pending",
    vendorId: VENDOR_ID,
    createdAt,
    updatedAt: createdAt
  };
}

async function placeOrder() {
  if (!isFirebaseReady) {
    showToast("Add your Firebase config first", "error");
    return;
  }

  sanitizeCart();
  if (!Object.keys(cart).length) {
    showToast("Add items first", "error");
    return;
  }

  const hasUnavailable = Object.keys(cart).some((id) => {
    const item = getMenuItem(id);
    return !item || !item.available;
  });
  if (hasUnavailable) {
    showToast("Remove unavailable items", "error");
    return;
  }

  const btn = document.getElementById("placeOrderBtn");
  btn.innerHTML = '<span class="spinner"></span>';
  btn.disabled = true;

  try {
    const payload = buildOrderPayload();
    const orderRef = push(ref(db, `vendors/${VENDOR_ID}/orders`));
    await set(orderRef, payload);
    currentOrderKey = orderRef.key;
    currentOrderPublicId = payload.publicId;
    localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, currentOrderKey);
    attachOrderListener(currentOrderKey);
    closeCart();
    showPaymentModal(payload.totalAmount);
    cart = {};
    updateCartUI();
    renderMenu();
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";
  } catch (error) {
    console.error(error);
    showToast("Order could not be placed", "error");
  } finally {
    btn.innerHTML = "Proceed to Payment →";
    btn.disabled = false;
  }
}

function showPaymentModal(amount) {
  document.getElementById("payAmount").textContent = `₹${amount}`;
  document.getElementById("upiQrContainer").innerHTML = generateQRSVG(amount);
  document.getElementById("paymentModal").classList.add("open");
}

function generateQRSVG(amount) {
  const cells = [];
  for (let row = 0; row < 21; row += 1) {
    for (let col = 0; col < 21; col += 1) {
      const isCorner = (row < 7 && col < 7) || (row < 7 && col >= 14) || (row >= 14 && col < 7);
      const isData = !isCorner && (Math.sin(row * 3.7 + col * 2.3 + amount) > 0.1 || (row + col) % 3 === 0);
      if (isCorner || isData) {
        cells.push(`<rect x="${col * 7 + 7}" y="${row * 7 + 7}" width="6" height="6" rx="1" fill="#1A0A00"/>`);
      }
    }
  }

  const corners = [[7, 7], [7, 112], [112, 7]];
  const cornerSvg = corners.map(([x, y]) => `
    <rect x="${x}" y="${y}" width="42" height="42" rx="6" fill="none" stroke="#1A0A00" stroke-width="4"/>
    <rect x="${x + 12}" y="${y + 12}" width="18" height="18" rx="3" fill="#1A0A00"/>
  `).join("");

  return `<svg viewBox="0 0 168 168" xmlns="http://www.w3.org/2000/svg">
    <rect width="168" height="168" fill="white" rx="8"/>
    ${cells.join("")}
    ${cornerSvg}
    <rect x="78" y="78" width="12" height="12" rx="2" fill="#FF6B1A"/>
  </svg>`;
}

async function confirmPaid() {
  if (!isFirebaseReady || !currentOrderKey) return;
  try {
    await update(ref(db, `vendors/${VENDOR_ID}/orders/${currentOrderKey}`), {
      paymentStatus: "submitted",
      customerConfirmedPaymentAt: Date.now(),
      updatedAt: Date.now()
    });
    document.getElementById("paymentModal").classList.remove("open");
    showOrderStatus();
    showToast("Payment marked for Goenkara confirmation", "success");
  } catch (error) {
    console.error(error);
    showToast("Could not update payment status", "error");
  }
}

function goBackToPayment() {
  if (!currentOrderData || currentOrderData.status !== "pending_payment") {
    return;
  }
  showPaymentModal(currentOrderData.totalAmount || 0);
}

async function cancelPayment() {
  document.getElementById("paymentModal").classList.remove("open");
  if (!isFirebaseReady || !currentOrderKey) {
    showToast("Order cancelled", "error");
    return;
  }

  try {
    await update(ref(db, `vendors/${VENDOR_ID}/orders/${currentOrderKey}`), {
      status: "cancelled",
      paymentStatus: "cancelled",
      updatedAt: Date.now()
    });
    showToast("Order cancelled", "error");
  } catch (error) {
    console.error(error);
    showToast("Could not cancel order", "error");
  }
}

function showOrderStatus() {
  document.getElementById("mainContent").classList.add("hidden");
  document.getElementById("stickyCart").style.display = "none";
  document.getElementById("statusPage").classList.add("active");
  document.getElementById("displayOrderId").textContent = currentOrderPublicId || "—";
}

function renderStatusTimeline(order) {
  currentOrderData = order;
  const statusActions = document.getElementById("statusActions");
  const payWarning = document.getElementById("payWarning");

  if (order.status === "cancelled") {
    statusActions.classList.remove("visible");
    document.getElementById("statusIcon").textContent = "✕";
    document.getElementById("statusIcon").style.background = "#FFE5E5";
    document.getElementById("statusTitle").textContent = "Order Cancelled";
    document.getElementById("statusSub").textContent = "This order was cancelled before completion.";
    document.getElementById("statusTimeline").innerHTML = `
      <div class="timeline-step">
        <div><div class="t-dot done">✓</div><div class="t-line"></div></div>
        <div><div class="t-text" style="color:var(--deep)">Order placed</div></div>
      </div>
      <div class="timeline-step">
        <div><div class="t-dot active">!</div></div>
        <div><div class="t-text" style="color:var(--deep)">Cancelled</div></div>
      </div>`;
    return;
  }

  const currentIndex = Math.max(0, STATUS_STEPS.findIndex((step) => step.key === (order.status || "pending_payment")));
  const activeStep = STATUS_STEPS[currentIndex];
  const shouldShowPayActions = order.status === "pending_payment";
  statusActions.classList.toggle("visible", shouldShowPayActions);
  if (shouldShowPayActions) {
    payWarning.innerHTML = order.paymentStatus === "submitted"
      ? "<strong>Payment not completed yet?</strong> If you clicked proceed without actually paying, this order will not be accepted. Please go back, complete the payment, and then continue."
      : "<strong>Payment required:</strong> if you continue without completing payment, the vendor will not accept the order. Please pay first and then proceed.";
  }
  document.getElementById("statusIcon").textContent = activeStep.icon;
  document.getElementById("statusIcon").style.background = activeStep.bg;
  document.getElementById("statusTitle").textContent = activeStep.label;
  document.getElementById("statusSub").textContent =
    order.status === "completed" ? "Thanks for ordering with us." :
    order.status === "ready" ? "Come collect your order at the counter." :
    order.status === "preparing" ? "Your food is being freshly prepared." :
    order.status === "paid" ? "Vendor confirmed payment. Cooking starts soon." :
    order.paymentStatus === "submitted" ? "Payment submitted. Waiting for Goenkara confirmation." :
    "Complete the UPI payment to continue.";

  document.getElementById("statusTimeline").innerHTML = STATUS_STEPS.map((step, index) => {
    const done = index < currentIndex;
    const active = index === currentIndex;
    return `<div class="timeline-step">
      <div>
        <div class="t-dot ${done ? "done" : active ? "active" : ""}">${done ? "✓" : index + 1}</div>
        ${index < STATUS_STEPS.length - 1 ? `<div class="t-line ${done ? "done" : ""}"></div>` : ""}
      </div>
      <div>
        <div class="t-text" style="color:${done || active ? "var(--deep)" : "var(--muted)"}">${step.label}</div>
      </div>
    </div>`;
  }).join("");
}

function attachOrderListener(orderKey) {
  if (!isFirebaseReady || !orderKey) return;
  if (stopOrderListener) stopOrderListener();
  stopOrderListener = onValue(ref(db, `vendors/${VENDOR_ID}/orders/${orderKey}`), (snapshot) => {
    const order = snapshot.val();
    if (!order) {
      resetApp();
      return;
    }

    currentOrderPublicId = order.publicId || currentOrderPublicId;
    showOrderStatus();
    renderStatusTimeline(order);
  });
}

function resetApp() {
  if (stopOrderListener) {
    stopOrderListener();
    stopOrderListener = null;
  }
  cart = {};
  currentOrderKey = null;
  currentOrderPublicId = null;
  currentOrderData = null;
  localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
  document.getElementById("paymentModal").classList.remove("open");
  document.getElementById("mainContent").classList.remove("hidden");
  document.getElementById("stickyCart").style.display = "";
  document.getElementById("statusPage").classList.remove("active");
  document.getElementById("searchInput").value = "";
  activeCategory = "All";
  renderCategories();
  renderMenu();
  updateCartUI();
}

function showToast(msg, type = "") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast show ${type}`.trim();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

function updateProfileUI() {
  document.getElementById("upiIdDisplay").textContent = `UPI: ${profile.upiId || DEFAULT_PROFILE.upiId}`;
  const brandName = document.getElementById("brandName");
  const brandAddress = document.getElementById("brandAddress");
  const brandInstagram = document.getElementById("brandInstagram");

  if (brandName) brandName.textContent = profile.cartName || "Goenkara Food Cart";
  if (brandAddress) brandAddress.textContent = profile.address || profile.location || "Near Guirim Cross, Bardez, Guirim, Mapusa, Goa 403507";
  if (brandInstagram) brandInstagram.href = profile.instagramUrl || "https://www.instagram.com/goenkaraa/";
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

function subscribeToVendorData() {
  onValue(ref(db, `vendors/${VENDOR_ID}/profile`), (snapshot) => {
    profile = { ...DEFAULT_PROFILE, ...(snapshot.val() || {}) };
    updateProfileUI();
  });

  onValue(ref(db, `vendors/${VENDOR_ID}/menu`), (snapshot) => {
    MENU = Object.values(snapshot.val() || {}).sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));
    sanitizeCart();
    renderCategories();
    renderMenu();
    renderCartItems();
    updateCartUI();
  });
}

async function initFirebase() {
  renderCategories();
  renderMenu();
  updateCartUI();
  updateProfileUI();

  if (!hasUsableFirebaseConfig(FIREBASE_CONFIG)) {
    showToast("Add your Firebase config in both HTML files to enable live sync", "error");
    return;
  }

  const app = initializeApp(FIREBASE_CONFIG);
  db = getDatabase(app);
  isFirebaseReady = true;
  await ensureSeedData();
  subscribeToVendorData();

  if (currentOrderKey) {
    attachOrderListener(currentOrderKey);
  }
}

window.setCategory = setCategory;
window.filterMenu = filterMenu;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.openCart = openCart;
window.closeCart = closeCart;
window.placeOrder = placeOrder;
window.confirmPaid = confirmPaid;
window.cancelPayment = cancelPayment;
window.goBackToPayment = goBackToPayment;
window.resetApp = resetApp;

initFirebase().catch((error) => {
  console.error(error);
  showToast("Firebase could not be initialized", "error");
});

