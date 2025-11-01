/* script.js - Aurevia
   - Cart persists to localStorage (key: aurevia_cart_v1)
   - Products defined in PRODUCTS array
   - Functions exposed for pages: appRenderProducts, appSignup, appLogin
   - Preloader hides on window load
*/

// Product catalog (edit image paths to real files in /images/)
const PRODUCTS = [
  { id: 'm-jacket', name: 'Men Denim Jacket', price: 59.99, category: 'Men', img: 'images/jacket-men.jpg' },
  { id: 'm-shoes', name: 'Running Shoes', price: 89.99, category: 'Men', img: 'images/shoes.jpg' },
  { id: 'w-jacket', name: 'Women Denim Jacket', price: 64.99, category: 'Women', img: 'images/jacket-women.jpg' },
  { id: 'handbag', name: 'Handbag', price: 79.99, category: 'Women', img: 'images/handbag.jpg' },
  { id: 'ring-gold', name: 'Gold Ring', price: 129.99, category: 'Rings', img: 'images/ring.jpg' },
  { id: 'bracelet-elegant', name: 'Elegant Bracelet', price: 49.99, category: 'Bracelet', img: 'images/bracelet.jpg' },
  { id: 'necklace-pearl', name: 'Pearl Necklace', price: 149.99, category: 'Necklace', img: 'images/necklace.jpg' },
  { id: 'bangle-classic', name: 'Classic Bangle', price: 39.99, category: 'Bangles', img: 'images/bangle.jpg' }
];

// LocalStorage keys
const LS_CART = 'aurevia_cart_v1';
const LS_USERS = 'aurevia_users_v1';
const LS_SESSION = 'aurevia_session_v1';

// helpers
const $ = (s, base = document) => base.querySelector(s);
const $$ = (s, base = document) => Array.from(base.querySelectorAll(s));
const fmt = n => '$' + n.toFixed(2);
const jparse = (s, fallback) => { try { return JSON.parse(s); } catch (e) { return fallback; } };
const getCart = () => jparse(localStorage.getItem(LS_CART), {});
const setCart = (c) => localStorage.setItem(LS_CART, JSON.stringify(c));

// --- Add to cart (fixed and reliable) ---
function addToCart(productId, qty = 1) {
  if (!productId) return;
  const p = PRODUCTS.find(x => x.id === productId);
  if (!p) {
    console.warn('Product not found:', productId);
    return;
  }
  const cart = getCart();
  cart[productId] = (cart[productId] || 0) + Math.max(1, Math.floor(qty));
  setCart(cart);
  renderCartCount();
  openCartDrawer();
}

// Remove from cart
function removeFromCart(productId) {
  const cart = getCart();
  if (cart[productId]) delete cart[productId];
  setCart(cart);
  renderDrawer();
  renderCartCount();
}

// Set quantity
function setQty(productId, qty) {
  const q = Math.max(1, Math.floor(qty));
  const cart = getCart();
  if (!cart[productId]) return;
  cart[productId] = q;
  setCart(cart);
  renderDrawer();
  renderCartCount();
}

function clearCart() {
  localStorage.removeItem(LS_CART);
  renderDrawer();
  renderCartCount();
}

function cartTotal() {
  const cart = getCart();
  let total = 0;
  for (const id in cart) {
    const p = PRODUCTS.find(x => x.id === id);
    if (p) total += p.price * cart[id];
  }
  return total;
}

// Render cart count across pages
function renderCartCount() {
  const c = getCart();
  const count = Object.values(c).reduce((s, n) => s + n, 0);
  ['#cart-count', '#cart-count-shop', '#cart-count-login', '#cart-count-signup', '#cart-count-shop'].forEach(sel => {
    const el = document.querySelector(sel);
    if (el) el.textContent = count;
  });
}

// Create product card (reusable)
function createProductCard(product) {
  const el = document.createElement('article');
  el.className = 'product-card';
  el.innerHTML = `
    <div class="product-thumb"><img src="${product.img}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='https://via.placeholder.com/600x400?text=No+Image'"></div>
    <div class="product-title">${escapeHtml(product.name)}</div>
    <div class="product-meta">${escapeHtml(product.category)}</div>
    <div class="product-row">
      <div class="price">${fmt(product.price)}</div>
      <div class="spacer"></div>
      <button class="btn add-to-cart" data-id="${product.id}">Add to Cart</button>
    </div>
  `;
  const btn = el.querySelector('.add-to-cart');
  if (btn) btn.addEventListener('click', () => {
    addToCart(product.id, 1);
    // small feedback animation
    el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 300 });
  });
  return el;
}

// Expose AUREVIA_PRODUCTS and createProductCard for page scripts
window.AUREVIA_PRODUCTS = PRODUCTS;
window.createProductCard = createProductCard;

// Render products into target with optional category filter, sort, and search
function renderProducts(targetSelector, category = 'All', sort = 'featured', query = '') {
  const target = document.querySelector(targetSelector);
  if (!target) return;
  target.innerHTML = '';
  let items = PRODUCTS.slice();

  if (category && category !== 'All') items = items.filter(p => p.category === category);
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    items = items.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  }

  if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);

  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'card muted';
    empty.textContent = 'No products found.';
    target.appendChild(empty);
    return;
  }

  items.forEach(p => target.appendChild(createProductCard(p)));
}

// Make available to shop page
window.appRenderProducts = renderProducts;

// --- CART DRAWER: render/open/close ---
function openCartDrawer() {
  const dr = document.getElementById('cartDrawer');
  if (!dr) return;
  dr.classList.add('open');
  dr.setAttribute('aria-hidden', 'false');
  renderDrawer();
}
function closeCartDrawer() {
  const dr = document.getElementById('cartDrawer');
  if (!dr) return;
  dr.classList.remove('open');
  dr.setAttribute('aria-hidden', 'true');
}

function renderDrawer() {
  // find any of the possible drawer body IDs (used across pages)
  const body = document.getElementById('drawerBody') || document.getElementById('drawerBodyShop') || document.getElementById('drawerBodyLogin') || document.getElementById('drawerBodySignup');
  const totalEl = document.getElementById('drawerTotal') || document.getElementById('drawerTotalShop') || document.getElementById('drawerTotalLogin') || document.getElementById('drawerTotalSignup');
  if (!body) return;
  body.innerHTML = '';
  const cart = getCart();
  const ids = Object.keys(cart);
  if (!ids.length) {
    body.innerHTML = '<div class="card muted">Your cart is empty.</div>';
    if (totalEl) totalEl.textContent = fmt(0);
    return;
  }
  ids.forEach(id => {
    const p = PRODUCTS.find(x => x.id === id);
    if (!p) return;
    const item = document.createElement('div');
    item.className = 'cart-item';
    item.innerHTML = `
      <img src="${p.img}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='https://via.placeholder.com/72'">
      <div>
        <div style="font-weight:800">${escapeHtml(p.name)}</div>
        <div class="muted">${fmt(p.price)}</div>
      </div>
      <div class="qty-controls">
        <button class="btn ghost" data-decrease="${id}">-</button>
        <input data-qty="${id}" type="number" min="1" value="${cart[id]}" />
        <button class="btn ghost" data-increase="${id}">+</button>
        <button class="btn ghost" data-remove="${id}">Remove</button>
      </div>
    `;
    body.appendChild(item);
  });

  // wire actions
  body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', e => {
    removeFromCart(e.currentTarget.getAttribute('data-remove'));
  }));
  body.querySelectorAll('[data-increase]').forEach(b => b.addEventListener('click', e => {
    const id = e.currentTarget.getAttribute('data-increase');
    const cart = getCart();
    setQty(id, (cart[id] || 0) + 1);
  }));
  body.querySelectorAll('[data-decrease]').forEach(b => b.addEventListener('click', e => {
    const id = e.currentTarget.getAttribute('data-decrease');
    const cart = getCart();
    setQty(id, Math.max(1, (cart[id] || 1) - 1));
  }));
  body.querySelectorAll('[data-qty]').forEach(inp => inp.addEventListener('change', e => {
    const id = e.currentTarget.getAttribute('data-qty');
    const val = Number(e.currentTarget.value) || 1;
    setQty(id, val);
  }));

  if (totalEl) totalEl.textContent = fmt(cartTotal());
}

// --- Simple local auth for demo (and placeholders for Firebase) ---
function getUsers() { return jparse(localStorage.getItem(LS_USERS), {}); }
function saveUsers(u) { localStorage.setItem(LS_USERS, JSON.stringify(u)); }
function saveSession(u) { localStorage.setItem(LS_SESSION, JSON.stringify(u)); }
function getSession() { return jparse(localStorage.getItem(LS_SESSION), null); }
function clearSession() { localStorage.removeItem(LS_SESSION); }

function appSignup(username, email, password) {
  if (!username || !password) return { ok: false, message: 'Please provide username & password.' };
  if (password.length < 6) return { ok: false, message: 'Password must be at least 6 characters.' };
  const users = getUsers();
  if (users[username]) return { ok: false, message: 'Username already exists.' };
  users[username] = { username, email, password };
  saveUsers(users);
  saveSession({ username });
  return { ok: true };
}
function appLogin(username, password) {
  const users = getUsers();
  if (!users[username]) return { ok: false, message: 'User not found.' };
  if (users[username].password !== password) return { ok: false, message: 'Incorrect password.' };
  saveSession({ username });
  return { ok: true };
}

/* Firebase integration notes:
   - To use Firebase Auth, include Firebase scripts and initialize firebase in a new firebase.js,
     then replace appSignup/appLogin to call firebase.auth().createUserWithEmailAndPassword or signInWithEmailAndPassword.
   - After successful Firebase auth, saveSession with uid/email as desired.
*/

// small helper
function escapeHtml(s) { return (s + '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c)); }

// --- Preloader logic ---
window.addEventListener('load', () => {
  const pre = document.getElementById('preloader');
  if (pre) {
    // fade out nicely
    pre.style.transition = 'opacity 360ms ease';
    pre.style.opacity = '0';
    setTimeout(() => { pre.style.display = 'none'; }, 400);
  }
  // initial states
  renderCartCount();
  renderDrawer();
  // set footer years
  ['year','year-shop','year-login','year-signup'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = new Date().getFullYear();
  });
});

// --- Wire page-level controls when DOM ready ---
document.addEventListener('DOMContentLoaded', () => {
  // wire header cart buttons
  ['cartBtn','cartBtnShop','cartBtnLogin','cartBtnSignup'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', openCartDrawer);
  });

  // close drawer buttons (multiple ids across pages)
  ['closeCart','closeCartShop','closeCartLogin','closeCartSignup'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeCartDrawer);
  });

  // drawer clear & checkout (support multiple IDs)
  ['drawerClear','drawerClearShop','drawerClearLogin','drawerClearSignup'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { if (confirm('Clear cart?')) clearCart(); });
  });
  ['drawerCheckout','drawerCheckoutShop','drawerCheckoutLogin','drawerCheckoutSignup'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { alert('Demo checkout - no payment processed.'); });
  });

  // mobile nav: simple toggle (IDs in pages)
  ['mobileMenuBtn','mobileMenuBtnShop'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => {
      const mob = document.getElementById('mobileNav') || document.getElementById('mobileNavShop');
      if (!mob) return;
      mob.style.display = mob.style.display === 'block' ? 'none' : 'block';
    });
  });

  // product search on shop page (if present)
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    let t = null;
    searchInput.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const q = searchInput.value.trim();
        appRenderProducts('#productGrid', 'All', 'featured', q);
      }, 200);
    });
  }

  // category tiles on shop page
  document.querySelectorAll('.cat-tile').forEach(btn => btn.addEventListener('click', () => {
    const cat = btn.dataset.cat || 'All';
    appRenderProducts('#productGrid', cat);
  }));

  // render count & drawer on load
  renderCartCount();
  renderDrawer();
});

// expose functions globally for page scripts
window.addToCart = addToCart;
window.appSignup = appSignup;
window.appLogin = appLogin;
window.appRenderProducts = renderProducts;
window.renderDrawer = renderDrawer;
window.renderCartCount = renderCartCount;
window.getCart = getCart;
window.cartTotal = cartTotal;
window.createProductCard = createProductCard;
window.AUREVIA_PRODUCTS = PRODUCTS;
