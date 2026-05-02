const STORE = {
  name: "Lucky Mobile Shop",
  phone: "9080920224",
  whatsapp: "919080920224",
  location: "Tiruppur, Tamil Nadu, India",
  heroImage:
    "url('https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1800&q=80')"
};

const CATEGORIES = ["Mobiles", "Accessories", "Tempered Glass", "Daily Essentials"];
const CART_KEY = "lucky-mobile-cart-v1";
const ADMIN_PIN_KEY = "lucky-mobile-admin-pin";

const state = {
  products: [],
  cart: loadCart(),
  currentSort: "featured"
};

const app = document.querySelector("#app");
const cartCount = document.querySelector("#cartCount");
const searchForm = document.querySelector("#searchForm");
const siteSearch = document.querySelector("#siteSearch");
const toast = document.querySelector("#toast");

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

document.addEventListener("DOMContentLoaded", init);
window.addEventListener("hashchange", renderRoute);

async function init() {
  bindGlobalEvents();
  await loadProducts();
  updateCartBadge();
  renderRoute();
}

function bindGlobalEvents() {
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = siteSearch.value.trim();
    navigate(`#/products${query ? `?search=${encodeURIComponent(query)}` : ""}`);
  });

  document.body.addEventListener("click", async (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === "add-to-cart") {
      addToCart(id, Number(target.dataset.qty || 1));
    }

    if (action === "remove-cart") {
      removeFromCart(id);
    }

    if (action === "cart-qty") {
      updateCartQuantity(id, Number(target.dataset.qty));
    }

    if (action === "clear-cart") {
      clearCart();
    }

    if (action === "edit-product") {
      fillAdminForm(id);
    }

    if (action === "delete-product") {
      await deleteProduct(id);
    }
  });
}

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Products could not be loaded.");
    state.products = await response.json();
  } catch (error) {
    showToast("Unable to load products. Start the backend server and refresh.", true);
    state.products = [];
  }
}

async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  const adminPin = sessionStorage.getItem(ADMIN_PIN_KEY);
  if (adminPin) headers["x-admin-pin"] = adminPin;

  const response = await fetch(path, { ...options, headers });
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json() : null;
  if (!response.ok) {
    throw new Error(body?.message || "Request failed.");
  }
  return body;
}

function getRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path = "", queryString = ""] = raw.split("?");
  return {
    path,
    query: new URLSearchParams(queryString)
  };
}

function navigate(hash) {
  window.location.hash = hash;
}

function renderRoute() {
  const route = getRoute();
  updateActiveCategory(route);

  if (!route.path) return renderHome();
  if (route.path === "products") return renderProductsPage(route.query);
  if (route.path.startsWith("product/")) return renderProductDetail(route.path.split("/")[1]);
  if (route.path === "cart") return renderCartPage();
  if (route.path === "checkout") return renderCheckoutPage();
  if (route.path === "admin") return renderAdminPage();
  renderNotFound();
}

function updateActiveCategory(route) {
  document.querySelectorAll(".category-rail a").forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === window.location.hash);
  });
}

function renderHome() {
  document.title = "Lucky Mobile Shop | Smartphones & Accessories in Tiruppur";
  const featured = [...state.products]
    .sort((a, b) => b.discount - a.discount || b.rating - a.rating)
    .slice(0, 8);

  app.innerHTML = `
    <section class="hero" style="--hero-image: ${STORE.heroImage}">
      <div class="container hero__content">
        <p class="eyebrow">Tiruppur's local mobile store</p>
        <h1>Lucky Mobile Shop</h1>
        <p>Shop trusted smartphones, chargers, earphones, cases, tempered glass, and daily-use mobile items with quick WhatsApp ordering and local support.</p>
        <div class="hero__actions">
          <a class="btn btn--accent" href="#/products?category=Mobiles">Shop Mobiles</a>
          <a class="btn btn--ghost" href="${whatsappLink()}" target="_blank" rel="noopener">Order on WhatsApp</a>
        </div>
        <dl class="hero__metrics">
          <div><dt>5+</dt><dd>Top mobile brands</dd></div>
          <div><dt>80+</dt><dd>Accessories in stock</dd></div>
          <div><dt>4.7</dt><dd>Customer rating</dd></div>
        </dl>
      </div>
    </section>

    <section class="service-bar container" aria-label="Store benefits">
      ${serviceItem("shield", "Genuine guidance", "Model-wise advice before you buy")}
      ${serviceItem("zap", "Fast accessories", "Chargers, cables, glass, and cases")}
      ${serviceItem("map", "Local support", "Visit us in Tiruppur for help")}
      ${serviceItem("message", "WhatsApp orders", "Send cart details instantly")}
    </section>

    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Shop by category</p>
          <h2>Everything your mobile needs</h2>
        </div>
        <a class="btn btn--ghost btn--sm" href="#/products">View all</a>
      </div>
      <div class="category-grid">
        ${categoryTile("Mobiles", "Samsung, Vivo, Oppo, Realme, Apple", "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80")}
        ${categoryTile("Accessories", "Chargers, earphones, cases, cables", "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=80")}
        ${categoryTile("Tempered Glass", "9H protection with store fitting", "https://images.unsplash.com/photo-1616410011236-7a42121dd981?auto=format&fit=crop&w=900&q=80")}
      </div>
    </section>

    <section class="section container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Featured products</p>
          <h2>Best deals this week</h2>
        </div>
        <a class="btn btn--dark btn--sm" href="#/products">Browse products</a>
      </div>
      <div class="product-grid">
        ${featured.map(productCard).join("")}
      </div>
    </section>

    ${reviewsSection()}
    ${contactSection()}
  `;

  wireImageFallbacks();
}

function renderProductsPage(query) {
  document.title = "Products | Lucky Mobile Shop";
  const filters = {
    search: query.get("search") || "",
    category: query.get("category") || "",
    brand: query.get("brand") || "",
    minPrice: query.get("minPrice") || "",
    maxPrice: query.get("maxPrice") || ""
  };

  const filtered = sortProducts(applyFilters(state.products, filters), state.currentSort);
  const brands = [...new Set(state.products.map((product) => product.brand))].sort();

  app.innerHTML = `
    ${pageHero("Products", "Filter by brand, category, and price to find the right mobile or accessory.", "Home", "#/")}
    <section class="section container catalog-layout">
      <details class="filters" open>
        <summary>Filters <span>+</span></summary>
        <form class="filters__body" id="filterForm">
          <div class="field">
            <label for="filterSearch">Search</label>
            <input id="filterSearch" name="search" type="search" value="${escapeAttr(filters.search)}" placeholder="Product name or brand">
          </div>
          <div class="field">
            <label for="filterCategory">Category</label>
            <select id="filterCategory" name="category">
              ${option("", "All categories", filters.category)}
              ${CATEGORIES.map((category) => option(category, category, filters.category)).join("")}
            </select>
          </div>
          <div class="field">
            <label for="filterBrand">Brand</label>
            <select id="filterBrand" name="brand">
              ${option("", "All brands", filters.brand)}
              ${brands.map((brand) => option(brand, brand, filters.brand)).join("")}
            </select>
          </div>
          <div class="field">
            <span>Price range</span>
            <div class="price-fields">
              <input name="minPrice" type="number" min="0" step="100" value="${escapeAttr(filters.minPrice)}" placeholder="Min">
              <input name="maxPrice" type="number" min="0" step="100" value="${escapeAttr(filters.maxPrice)}" placeholder="Max">
            </div>
          </div>
          <button class="btn btn--dark" type="submit">Apply Filters</button>
          <a class="btn btn--ghost" href="#/products">Reset</a>
        </form>
      </details>

      <div>
        <div class="catalog-toolbar">
          <span class="result-count">${filtered.length} product${filtered.length === 1 ? "" : "s"} found</span>
          <label class="sort-control">
            <span>Sort</span>
            <select id="sortProducts">
              ${option("featured", "Featured", state.currentSort)}
              ${option("price-low", "Price: Low to High", state.currentSort)}
              ${option("price-high", "Price: High to Low", state.currentSort)}
              ${option("rating", "Top Rated", state.currentSort)}
              ${option("discount", "Biggest Discount", state.currentSort)}
            </select>
          </label>
        </div>
        ${
          filtered.length
            ? `<div class="product-grid">${filtered.map(productCard).join("")}</div>`
            : `<div class="empty-state"><strong>No matching products</strong><span>Try another brand, category, or price range.</span></div>`
        }
      </div>
    </section>
  `;

  document.querySelector("#filterForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const params = new URLSearchParams(new FormData(event.currentTarget));
    [...params.entries()].forEach(([key, value]) => {
      if (!value) params.delete(key);
    });
    navigate(`#/products${params.toString() ? `?${params.toString()}` : ""}`);
  });

  document.querySelector("#sortProducts").addEventListener("change", (event) => {
    state.currentSort = event.target.value;
    renderProductsPage(query);
  });

  wireImageFallbacks();
}

function renderProductDetail(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return renderNotFound();
  const related = state.products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 4);

  document.title = `${product.name} | Lucky Mobile Shop`;
  app.innerHTML = `
    ${pageHero(product.name, product.category, "Products", "#/products")}
    <section class="section container">
      <div class="detail-layout">
        <div class="detail-gallery">
          <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" loading="eager" width="900" height="774">
        </div>
        <div class="detail-panel">
          <div class="product-meta">
            <span class="badge">${escapeHtml(product.badge)}</span>
            <span class="rating">${stars(product.rating)} ${Number(product.rating).toFixed(1)} (${product.reviews})</span>
          </div>
          <h1>${escapeHtml(product.name)}</h1>
          <div class="price-row">
            <span class="price">${formatPrice(product.price)}</span>
            <span class="mrp">${formatPrice(product.originalPrice)}</span>
            <span class="badge">${product.discount}% OFF</span>
          </div>
          <p>${escapeHtml(product.description)}</p>
          <ul class="spec-list">
            ${(product.specs || []).map((spec) => `<li>${escapeHtml(spec)}</li>`).join("")}
          </ul>
          <p><strong>Stock:</strong> ${product.stock > 0 ? `${product.stock} available` : "Out of stock"}</p>
          <div class="hero__actions">
            <button class="btn btn--accent" data-action="add-to-cart" data-id="${escapeAttr(product.id)}" ${product.stock ? "" : "disabled"}>Add to Cart</button>
            <a class="btn btn--ghost" href="${whatsappLink(`I am interested in ${product.name}`)}" target="_blank" rel="noopener">Ask on WhatsApp</a>
          </div>
        </div>
      </div>
    </section>
    ${
      related.length
        ? `<section class="section container"><div class="section-head"><div><p class="eyebrow">Related</p><h2>More in ${escapeHtml(product.category)}</h2></div></div><div class="product-grid">${related.map(productCard).join("")}</div></section>`
        : ""
    }
  `;

  wireImageFallbacks();
}

function renderCartPage() {
  document.title = "Cart | Lucky Mobile Shop";
  const items = cartItems();
  const totals = cartTotals();

  app.innerHTML = `
    ${pageHero("Cart", "Review items, update quantities, and continue to checkout or WhatsApp ordering.", "Home", "#/")}
    <section class="section container cart-layout">
      <div class="cart-list">
        ${
          items.length
            ? items.map(cartItemTemplate).join("")
            : `<div class="empty-state"><strong>Your cart is empty</strong><span>Add mobiles or accessories to start an order.</span><a class="btn btn--dark" href="#/products">Shop Products</a></div>`
        }
      </div>
      <aside class="summary-box">
        <h2>Order Summary</h2>
        ${summaryRows(totals)}
        <a class="btn btn--accent" href="#/checkout" ${items.length ? "" : 'aria-disabled="true"'}>Checkout</a>
        <a class="btn btn--ghost" href="${whatsappCartLink()}" target="_blank" rel="noopener">Send Cart on WhatsApp</a>
        ${items.length ? `<button class="btn btn--danger" data-action="clear-cart" type="button">Clear Cart</button>` : ""}
      </aside>
    </section>
  `;

  wireImageFallbacks();
}

function renderCheckoutPage() {
  document.title = "Checkout | Lucky Mobile Shop";
  const items = cartItems();
  const totals = cartTotals();

  if (!items.length) {
    navigate("#/cart");
    return;
  }

  app.innerHTML = `
    ${pageHero("Checkout", "Share your details and Lucky Mobile Shop will confirm availability by phone or WhatsApp.", "Cart", "#/cart")}
    <section class="section container checkout-layout">
      <form class="checkout-form" id="checkoutForm">
        <h2>Customer Details</h2>
        <div class="form-grid">
          <div class="field">
            <label for="customerName">Name</label>
            <input id="customerName" name="name" autocomplete="name" required minlength="2" placeholder="Your full name">
          </div>
          <div class="field">
            <label for="customerPhone">Phone number</label>
            <input id="customerPhone" name="phone" autocomplete="tel" required pattern="[6-9][0-9]{9}" inputmode="numeric" placeholder="10-digit mobile number">
          </div>
          <div class="field field--full">
            <label for="customerAddress">Address</label>
            <textarea id="customerAddress" name="address" autocomplete="street-address" required minlength="10" placeholder="Door number, street, area, Tiruppur"></textarea>
          </div>
        </div>
        <button class="btn btn--accent" type="submit">Place Order</button>
        <div id="checkoutMessage" aria-live="polite"></div>
      </form>
      <aside class="summary-box checkout-summary">
        <h2>Order Summary</h2>
        ${items
          .map(
            (item) => `
              <div class="summary-row">
                <span>${escapeHtml(item.product.name)} × ${item.quantity}</span>
                <strong>${formatPrice(item.product.price * item.quantity)}</strong>
              </div>
            `
          )
          .join("")}
        ${summaryRows(totals)}
      </aside>
    </section>
  `;

  document.querySelector("#checkoutForm").addEventListener("submit", submitOrder);
}

async function submitOrder(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  const message = document.querySelector("#checkoutMessage");
  const data = Object.fromEntries(new FormData(form));

  button.disabled = true;
  button.textContent = "Placing order...";

  try {
    const order = await apiRequest("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customer: data,
        items: Object.entries(state.cart).map(([id, quantity]) => ({ id, quantity }))
      })
    });
    clearCart(false);
    message.innerHTML = `<div class="success-box">Order ${escapeHtml(order.id)} placed successfully. Lucky Mobile Shop will contact you soon at ${escapeHtml(order.customer.phone)}.</div>`;
    showToast("Order placed successfully.");
    updateCartBadge();
  } catch (error) {
    message.innerHTML = `<div class="success-box" style="border-color: rgba(217,45,32,.28); background: rgba(217,45,32,.08); color:#912018;">${escapeHtml(error.message)}</div>`;
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = "Place Order";
  }
}

function renderAdminPage() {
  document.title = "Admin | Lucky Mobile Shop";
  app.innerHTML = `
    ${pageHero("Admin Panel", "Add, edit, and delete products from the JSON-backed catalogue.", "Home", "#/")}
    <section class="section container admin-layout">
      <form class="admin-panel" id="adminProductForm">
        <h2>Product Details</h2>
        <p>For production, set an ADMIN_PIN environment variable on the server and enter the same PIN here.</p>
        <input type="hidden" name="id" id="adminProductId">
        <div class="field">
          <label for="adminPin">Admin PIN</label>
          <input id="adminPin" type="password" placeholder="Required only if configured">
        </div>
        <div class="field">
          <label for="adminName">Product name</label>
          <input id="adminName" name="name" required>
        </div>
        <div class="form-grid">
          <div class="field">
            <label for="adminBrand">Brand</label>
            <input id="adminBrand" name="brand" required>
          </div>
          <div class="field">
            <label for="adminCategory">Category</label>
            <select id="adminCategory" name="category">
              ${CATEGORIES.map((category) => option(category, category, "")).join("")}
            </select>
          </div>
          <div class="field">
            <label for="adminPrice">Price</label>
            <input id="adminPrice" name="price" type="number" min="1" required>
          </div>
          <div class="field">
            <label for="adminOriginalPrice">MRP</label>
            <input id="adminOriginalPrice" name="originalPrice" type="number" min="1" required>
          </div>
          <div class="field">
            <label for="adminDiscount">Discount %</label>
            <input id="adminDiscount" name="discount" type="number" min="0" max="95" required>
          </div>
          <div class="field">
            <label for="adminStock">Stock</label>
            <input id="adminStock" name="stock" type="number" min="0" required>
          </div>
        </div>
        <div class="field">
          <label for="adminImage">Image URL</label>
          <input id="adminImage" name="image" type="url" required>
        </div>
        <div class="field">
          <label for="adminBadge">Badge</label>
          <input id="adminBadge" name="badge" placeholder="Best Value">
        </div>
        <div class="field">
          <label for="adminSpecs">Specs</label>
          <input id="adminSpecs" name="specs" placeholder="8 GB RAM, 128 GB Storage, 5G Ready">
        </div>
        <div class="field">
          <label for="adminDescription">Description</label>
          <textarea id="adminDescription" name="description" required></textarea>
        </div>
        <button class="btn btn--accent" type="submit">Save Product</button>
        <button class="btn btn--ghost" id="resetAdminForm" type="button">Reset Form</button>
      </form>

      <div class="admin-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">Catalogue</p>
            <h2>${state.products.length} products</h2>
          </div>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Brand</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.products
                .map(
                  (product) => `
                    <tr>
                      <td>${escapeHtml(product.name)}</td>
                      <td>${escapeHtml(product.brand)}</td>
                      <td>${escapeHtml(product.category)}</td>
                      <td>${formatPrice(product.price)}</td>
                      <td>${product.stock}</td>
                      <td>
                        <div class="admin-actions">
                          <button class="btn btn--ghost btn--sm" data-action="edit-product" data-id="${escapeAttr(product.id)}" type="button">Edit</button>
                          <button class="btn btn--danger btn--sm" data-action="delete-product" data-id="${escapeAttr(product.id)}" type="button">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;

  const adminPin = document.querySelector("#adminPin");
  adminPin.value = sessionStorage.getItem(ADMIN_PIN_KEY) || "";
  adminPin.addEventListener("input", () => {
    sessionStorage.setItem(ADMIN_PIN_KEY, adminPin.value.trim());
  });
  document.querySelector("#adminProductForm").addEventListener("submit", saveProduct);
  document.querySelector("#resetAdminForm").addEventListener("click", resetAdminForm);
}

async function saveProduct(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const payload = Object.fromEntries(new FormData(form));
  const id = payload.id;
  payload.specs = String(payload.specs || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  delete payload.id;

  try {
    const product = await apiRequest(id ? `/api/products/${id}` : "/api/products", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    await loadProducts();
    renderAdminPage();
    showToast(`${product.name} saved.`);
  } catch (error) {
    showToast(error.message, true);
  }
}

function fillAdminForm(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return;
  document.querySelector("#adminProductId").value = product.id;
  document.querySelector("#adminName").value = product.name;
  document.querySelector("#adminBrand").value = product.brand;
  document.querySelector("#adminCategory").value = product.category;
  document.querySelector("#adminPrice").value = product.price;
  document.querySelector("#adminOriginalPrice").value = product.originalPrice;
  document.querySelector("#adminDiscount").value = product.discount;
  document.querySelector("#adminStock").value = product.stock;
  document.querySelector("#adminImage").value = product.image;
  document.querySelector("#adminBadge").value = product.badge;
  document.querySelector("#adminSpecs").value = (product.specs || []).join(", ");
  document.querySelector("#adminDescription").value = product.description;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetAdminForm() {
  const form = document.querySelector("#adminProductForm");
  const pin = sessionStorage.getItem(ADMIN_PIN_KEY) || "";
  form.reset();
  document.querySelector("#adminProductId").value = "";
  document.querySelector("#adminPin").value = pin;
}

async function deleteProduct(id) {
  const product = state.products.find((item) => item.id === id);
  if (!product || !confirm(`Delete ${product.name}?`)) return;
  try {
    await apiRequest(`/api/products/${id}`, { method: "DELETE" });
    await loadProducts();
    renderAdminPage();
    showToast("Product deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

function renderNotFound() {
  document.title = "Page Not Found | Lucky Mobile Shop";
  app.innerHTML = `
    <section class="section container">
      <div class="empty-state">
        <strong>Page not found</strong>
        <span>The page may have moved or the product is unavailable.</span>
        <a class="btn btn--dark" href="#/">Go Home</a>
      </div>
    </section>
  `;
}

function applyFilters(products, filters) {
  const search = filters.search.toLowerCase();
  const min = Number(filters.minPrice) || 0;
  const max = Number(filters.maxPrice) || Number.MAX_SAFE_INTEGER;

  return products.filter((product) => {
    const searchable = `${product.name} ${product.brand} ${product.category}`.toLowerCase();
    return (
      (!search || searchable.includes(search)) &&
      (!filters.category || product.category === filters.category) &&
      (!filters.brand || product.brand === filters.brand) &&
      product.price >= min &&
      product.price <= max
    );
  });
}

function sortProducts(products, sort) {
  const sorted = [...products];
  const strategies = {
    "price-low": (a, b) => a.price - b.price,
    "price-high": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    discount: (a, b) => b.discount - a.discount,
    featured: (a, b) => b.rating + b.discount / 100 - (a.rating + a.discount / 100)
  };
  return sorted.sort(strategies[sort] || strategies.featured);
}

function productCard(product) {
  return `
    <article class="product-card">
      <a class="product-media" href="#/product/${escapeAttr(product.id)}" aria-label="View ${escapeAttr(product.name)}">
        <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" loading="lazy" width="450" height="390">
        <span class="discount">${product.discount}% OFF</span>
      </a>
      <div class="product-info">
        <div class="product-meta">
          <span class="product-brand">${escapeHtml(product.brand)}</span>
          <span class="badge">${escapeHtml(product.badge)}</span>
        </div>
        <h3 class="product-title"><a href="#/product/${escapeAttr(product.id)}">${escapeHtml(product.name)}</a></h3>
        <span class="rating">${stars(product.rating)} ${Number(product.rating).toFixed(1)}</span>
        <div class="price-row">
          <span class="price">${formatPrice(product.price)}</span>
          <span class="mrp">${formatPrice(product.originalPrice)}</span>
        </div>
        <button class="btn btn--accent" data-action="add-to-cart" data-id="${escapeAttr(product.id)}" ${product.stock ? "" : "disabled"} type="button">
          Add to Cart
        </button>
      </div>
    </article>
  `;
}

function categoryTile(category, text, image) {
  return `
    <a class="category-tile" href="#/products?category=${encodeURIComponent(category)}" style="--category-image: url('${image}')">
      <strong>${escapeHtml(category)}</strong>
      <span>${escapeHtml(text)}</span>
    </a>
  `;
}

function serviceItem(iconName, title, text) {
  return `
    <div class="service-item">
      ${icon(iconName)}
      <span><strong>${escapeHtml(title)}</strong><span>${escapeHtml(text)}</span></span>
    </div>
  `;
}

function pageHero(title, text, crumbLabel, crumbHref) {
  return `
    <section class="page-hero">
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${crumbHref}">${escapeHtml(crumbLabel)}</a>
          <span>/</span>
          <span>${escapeHtml(title)}</span>
        </nav>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(text)}</p>
      </div>
    </section>
  `;
}

function reviewsSection() {
  const reviews = [
    {
      name: "Karthik R.",
      rating: 5,
      text: "Helpful staff, good explanation before buying, and the tempered glass fitting was neat."
    },
    {
      name: "Nandhini S.",
      rating: 5,
      text: "Ordered a charger on WhatsApp and picked it up the same evening. Price was clear and fair."
    },
    {
      name: "Prakash M.",
      rating: 4,
      text: "Good collection of mobile cases and earphones. They suggested the right option for my phone model."
    }
  ];

  return `
    <section class="section reviews">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="eyebrow">Customer reviews</p>
            <h2>Trusted by local shoppers</h2>
          </div>
        </div>
        <div class="review-grid">
          ${reviews
            .map(
              (review) => `
                <article class="review-card">
                  <span class="rating">${stars(review.rating)} ${review.rating}.0</span>
                  <p>${escapeHtml(review.text)}</p>
                  <strong>${escapeHtml(review.name)}</strong>
                </article>
              `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}

function contactSection() {
  return `
    <section class="section container" id="contact">
      <div class="contact-grid">
        <div class="contact-copy">
          <p class="eyebrow">Visit or call</p>
          <h2>Lucky Mobile Shop, Tiruppur</h2>
          <p>Need help choosing a phone, charger, case, or tempered glass? Call or send your cart on WhatsApp and the shop team will confirm availability.</p>
          <div class="contact-actions">
            <a class="btn btn--accent" href="tel:+91${STORE.phone}">Call ${STORE.phone}</a>
            <a class="btn btn--dark" href="${whatsappLink()}" target="_blank" rel="noopener">WhatsApp Order</a>
          </div>
        </div>
        <div class="map-wrap">
          <iframe
            title="Lucky Mobile Shop location map"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            src="https://www.google.com/maps?q=Lucky%20Mobile%20Shop%20Tiruppur%20Tamil%20Nadu%20India&output=embed">
          </iframe>
        </div>
      </div>
    </section>
  `;
}

function loadCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

function addToCart(id, quantity = 1) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return showToast("Product unavailable.", true);
  const nextQty = Math.min(product.stock, (state.cart[id] || 0) + quantity);
  if (nextQty <= 0) return showToast("Product is out of stock.", true);
  state.cart[id] = nextQty;
  saveCart();
  updateCartBadge();
  showToast(`${product.name} added to cart.`);
}

function removeFromCart(id) {
  delete state.cart[id];
  saveCart();
  updateCartBadge();
  renderCartPage();
}

function updateCartQuantity(id, quantity) {
  const product = state.products.find((item) => item.id === id);
  if (!product) return;
  const nextQty = Math.max(1, Math.min(product.stock, quantity));
  state.cart[id] = nextQty;
  saveCart();
  updateCartBadge();
  renderCartPage();
}

function clearCart(render = true) {
  state.cart = {};
  saveCart();
  updateCartBadge();
  if (render) renderCartPage();
}

function cartItems() {
  return Object.entries(state.cart)
    .map(([id, quantity]) => ({
      product: state.products.find((item) => item.id === id),
      quantity
    }))
    .filter((item) => item.product);
}

function cartTotals() {
  const subtotal = cartItems().reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const mrpTotal = cartItems().reduce((sum, item) => sum + item.product.originalPrice * item.quantity, 0);
  const deliveryFee = subtotal && subtotal < 1000 ? 49 : 0;
  return {
    subtotal,
    savings: Math.max(0, mrpTotal - subtotal),
    deliveryFee,
    total: subtotal + deliveryFee
  };
}

function cartItemTemplate(item) {
  const { product, quantity } = item;
  return `
    <article class="cart-item">
      <img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" loading="lazy" width="88" height="88">
      <div>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${formatPrice(product.price)} • ${escapeHtml(product.brand)} • ${escapeHtml(product.category)}</p>
        <div class="cart-item__actions">
          <div class="qty-control" aria-label="Quantity for ${escapeAttr(product.name)}">
            <button type="button" data-action="cart-qty" data-id="${escapeAttr(product.id)}" data-qty="${quantity - 1}" aria-label="Decrease quantity">−</button>
            <span>${quantity}</span>
            <button type="button" data-action="cart-qty" data-id="${escapeAttr(product.id)}" data-qty="${quantity + 1}" aria-label="Increase quantity">+</button>
          </div>
          <strong>${formatPrice(product.price * quantity)}</strong>
          <button class="btn btn--ghost btn--sm" type="button" data-action="remove-cart" data-id="${escapeAttr(product.id)}">Remove</button>
        </div>
      </div>
    </article>
  `;
}

function summaryRows(totals) {
  return `
    <div class="summary-row"><span>Subtotal</span><strong>${formatPrice(totals.subtotal)}</strong></div>
    <div class="summary-row"><span>You save</span><strong>${formatPrice(totals.savings)}</strong></div>
    <div class="summary-row"><span>Delivery</span><strong>${totals.deliveryFee ? formatPrice(totals.deliveryFee) : "Free"}</strong></div>
    <div class="summary-row summary-row--total"><span>Total</span><strong>${formatPrice(totals.total)}</strong></div>
  `;
}

function updateCartBadge() {
  const count = Object.values(state.cart).reduce((sum, qty) => sum + Number(qty), 0);
  cartCount.textContent = count;
}

function whatsappLink(message = "Hello Lucky Mobile Shop, I want to know about your mobiles and accessories.") {
  return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(message)}`;
}

function whatsappCartLink() {
  const items = cartItems();
  if (!items.length) return whatsappLink();
  const totals = cartTotals();
  const lines = [
    `Hello Lucky Mobile Shop, I want to order:`,
    ...items.map((item) => `- ${item.product.name} x ${item.quantity}: ${formatPrice(item.product.price * item.quantity)}`),
    `Total: ${formatPrice(totals.total)}`
  ];
  return whatsappLink(lines.join("\n"));
}

function formatPrice(value) {
  return currency.format(Number(value) || 0);
}

function stars(rating) {
  const rounded = Math.round(Number(rating) || 0);
  return `<span class="rating-stars" aria-label="${rounded} out of 5 stars">${"★".repeat(rounded)}${"☆".repeat(5 - rounded)}</span>`;
}

function option(value, label, selected) {
  return `<option value="${escapeAttr(value)}" ${String(value) === String(selected) ? "selected" : ""}>${escapeHtml(label)}</option>`;
}

function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3200);
}

function wireImageFallbacks() {
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        img.src = placeholderImage(img.alt || STORE.name);
      },
      { once: true }
    );
  });
}

function placeholderImage(label) {
  const safeLabel = escapeHtml(label).slice(0, 38);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="720" viewBox="0 0 900 720">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop stop-color="#eef5ff"/>
          <stop offset="1" stop-color="#d9e9ff"/>
        </linearGradient>
      </defs>
      <rect width="900" height="720" fill="url(#bg)"/>
      <rect x="330" y="110" width="240" height="430" rx="38" fill="#0f2a4a"/>
      <rect x="354" y="146" width="192" height="340" rx="24" fill="#ffffff"/>
      <circle cx="450" cy="512" r="14" fill="#f8c630"/>
      <text x="450" y="628" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800" fill="#0f2a4a">${safeLabel}</text>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function icon(name) {
  const paths = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path>',
    zap: '<path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z"></path>',
    map: '<path d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3-6-3z"></path><path d="M9 3v15"></path><path d="M15 6v15"></path>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"></path>'
  };
  return `<svg class="inline-icon" aria-hidden="true" viewBox="0 0 24 24">${paths[name] || paths.shield}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}
