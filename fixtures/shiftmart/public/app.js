'use strict';

(function () {
  const BUGS = new Set(window.__SHIFTMART_BUGS__ || []);
  const bug = (id) => BUGS.has(id);

  const PRODUCTS = [
    { id: 'p1', name: 'Ceramic coffee mug', category: 'Kitchen', price: 1299, blurb: 'A 350 ml stoneware mug with a matte glaze.' },
    { id: 'p2', name: 'Espresso mug', category: 'Kitchen', price: 999, blurb: 'A small double-walled mug for a single shot.' },
    { id: 'p3', name: 'Travel Mug', category: 'Kitchen', price: 1850, blurb: 'A leak-proof steel mug that keeps drinks hot for six hours.' },
    { id: 'p4', name: 'Mug set of 4', category: 'Kitchen', price: 3400, blurb: 'Four stacking mugs in assorted colours.' },
    { id: 'p5', name: 'Bamboo cutting board', category: 'Kitchen', price: 2400, blurb: 'A reversible board with a juice groove.' },
    { id: 'p6', name: 'Desk lamp', category: 'Office', price: 3999, blurb: 'An LED lamp with three colour temperatures.' },
    { id: 'p7', name: 'Notebook pack', category: 'Office', price: 849, blurb: 'Three A5 dotted notebooks.' },
    { id: 'p8', name: 'Wireless mouse', category: 'Office', price: 2295, blurb: 'A quiet-click mouse with a USB receiver.' },
    { id: 'p9', name: 'Monitor stand', category: 'Office', price: 4500, blurb: 'A steel riser with a storage shelf.' },
    { id: 'p10', name: 'Water bottle', category: 'Outdoor', price: 1500, blurb: 'A 750 ml insulated bottle.' },
    { id: 'p11', name: 'Picnic blanket', category: 'Outdoor', price: 2999, blurb: 'A water-resistant blanket that folds into a pouch.' },
    { id: 'p12', name: 'Camping lantern', category: 'Outdoor', price: 2750, blurb: 'A rechargeable lantern with a dimmer.' },
  ];

  const ORDERS = [
    { number: 'SM-100231', date: '2026-11-28', items: 2, total: 4500, status: 'Delivered' },
    { number: 'SM-100198', date: '2026-10-14', items: 1, total: 1850, status: 'Delivered' },
    { number: 'SM-100154', date: '2026-09-02', items: 3, total: 6247, status: 'Returned' },
  ];

  const VALID_USER = { username: 'demo', password: 'shiftmart123' };
  const CART_KEY = 'shiftmart.cart';
  const USER_KEY = 'shiftmart.user';
  const COUPON_KEY = 'shiftmart.coupon';
  const ORDER_KEY = 'shiftmart.lastOrder';
  const COUPONS = { SAVE10: 0.1 };

  const $ = (selector, root = document) => root.querySelector(selector);
  const money = (cents) => `$${(cents / 100).toFixed(2)}`;
  const productById = (id) => PRODUCTS.find((p) => p.id === id) || null;
  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function readCart() {
    try {
      const lines = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(lines) ? lines.filter((line) => productById(line.id)) : [];
    } catch {
      return [];
    }
  }
  const writeCart = (lines) => localStorage.setItem(CART_KEY, JSON.stringify(lines));
  const cartCount = () => readCart().reduce((sum, line) => sum + line.qty, 0);
  const currentUser = () => localStorage.getItem(USER_KEY);

  function addToCart(id, qty) {
    const lines = readCart();
    const existing = lines.find((line) => line.id === id);
    if (existing) existing.qty = Math.min(10, existing.qty + qty);
    else lines.push({ id, qty });
    writeCart(lines);
  }

  function subtotalCents(lines) {
    return lines.reduce((sum, line, index) => {
      // M2: every line after the first is counted once, whatever its quantity.
      const qty = bug('M2') && index > 0 ? 1 : line.qty;
      return sum + productById(line.id).price * qty;
    }, 0);
  }

  function totals(lines) {
    const subtotal = subtotalCents(lines);
    const coupon = localStorage.getItem(COUPON_KEY);
    const rate = coupon && COUPONS[coupon] ? COUPONS[coupon] : 0;
    const discount = Math.round(subtotal * rate);
    return { subtotal, discount, total: subtotal - discount, coupon: rate ? coupon : null };
  }

  const CATEGORY_STYLES = {
    Kitchen: { g1: '#0d9488', g2: '#2dd4bf', icon: '<path d="M195 110h90v80c0 13-11 24-24 24h-42c-13 0-24-11-24-24V110z" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linejoin="round"/><path d="M285 125h14c11 0 20 9 20 20v8c0 11-9 20-20 20h-14" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' },
    Office: { g1: '#6366f1', g2: '#818cf8', icon: '<rect x="175" y="95" width="130" height="85" rx="6" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5"/><line x1="240" y1="180" x2="240" y2="200" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linecap="round"/><line x1="210" y1="200" x2="270" y2="200" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linecap="round"/>' },
    Outdoor: { g1: '#f59e0b', g2: '#fbbf24', icon: '<path d="M165 220L240 110L315 220" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M195 220L252 148L310 220" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="320" cy="105" r="18" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5"/>' },
  };

  function productThumb(product) {
    const s = CATEGORY_STYLES[product.category] || { g1: '#64748b', g2: '#94a3b8', icon: '' };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${s.g1}"/><stop offset="100%" stop-color="${s.g2}"/></linearGradient></defs><rect width="480" height="320" fill="url(#g)"/>${s.icon}</svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function productImage(product) {
    const s = CATEGORY_STYLES[product.category] || { g1: '#64748b', g2: '#94a3b8', icon: '' };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${s.g1}"/><stop offset="100%" stop-color="${s.g2}"/></linearGradient></defs><rect width="480" height="320" fill="url(#g)"/>${s.icon}<text x="240" y="280" fill="rgba(255,255,255,0.9)" font-family="Segoe UI,Arial,sans-serif" font-size="22" text-anchor="middle" font-weight="600">${esc(product.name)}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  // -------------------------------------------------------------------------
  // Site chrome
  // -------------------------------------------------------------------------

  function renderHeader() {
    const header = $('#site-header');
    if (!header) return;
    const user = currentUser();
    const account = user
      ? `<a href="account.html" id="user-greeting" data-testid="user-greeting">Hi, ${esc(user)}</a>`
      : `<a href="login.html" id="sign-in-link">Sign in</a>`;
    header.innerHTML = `
      <a class="logo" href="index.html"><svg class="logo-icon" viewBox="0 0 28 28" width="28" height="28" fill="none"><rect x="3" y="9" width="22" height="17" rx="3" fill="#0d9488"/><path d="M9 9V7a5 5 0 0110 0v2" stroke="#0d9488" stroke-width="2.5"/><path d="M10 18l4-4 4 4" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="14" y1="14" x2="14" y2="22" stroke="white" stroke-width="2" stroke-linecap="round"/></svg> ShiftMart</a>
      <nav class="main-nav" aria-label="Main">
        <a href="index.html">Shop</a>
        <div class="nav-categories" tabindex="0" aria-haspopup="true">
          <span class="nav-label">Categories</span>
          <ul class="submenu" data-testid="categories-submenu">
            <li><a href="index.html?category=Kitchen">Kitchen</a></li>
            <li><a href="index.html?category=Office">Office</a></li>
            <li><a href="index.html?category=Outdoor">Outdoor</a></li>
          </ul>
        </div>
        <a href="cart.html" id="cart-link" data-testid="cart-link">Cart (${cartCount()})</a>
        ${account}
      </nav>`;
  }

  function renderFooter() {
    const footer = $('#site-footer');
    if (!footer) return;
    footer.innerHTML = `
      <nav aria-label="Footer">
        <a href="help.html" target="_blank" rel="noopener">Help Center</a>
        <a href="help.html#returns" target="_blank" rel="noopener">Returns</a>
      </nav>
      <p>ShiftMart is a demo store with synthetic data, built for TestShift.</p>`;
  }

  // -------------------------------------------------------------------------
  // Pages
  // -------------------------------------------------------------------------

  function homePage() {
    const form = $('#search-form');
    const input = $('#search');
    const select = $('#category-filter');
    const grid = $('#product-grid');
    const count = $('#results-count');
    const loading = $('.loading-indicator');
    const empty = $('[data-testid="empty-state"]');
    const state = { query: '', category: 'all' };
    let timer = null;

    function filtered() {
      let list = PRODUCTS;
      if (state.category !== 'all') {
        // M6: choosing Kitchen shows the Office range.
        const wanted = bug('M6') && state.category === 'kitchen' ? 'office' : state.category;
        list = list.filter((p) => p.category.toLowerCase() === wanted);
      }
      const query = state.query.trim().toLowerCase();
      if (query) {
        // M1: names are compared without lower-casing them, so "Travel Mug" no longer matches "mug".
        list = list.filter((p) => (bug('M1') ? p.name : p.name.toLowerCase()).includes(query));
      }
      return list;
    }

    function render(list) {
      grid.innerHTML = list
        .map(
          (p) => `
          <li class="product-card" data-testid="product-card" data-product-id="${p.id}">
            <a class="product-link" href="product.html?id=${p.id}">
              <img class="product-thumb" src="${productThumb(p)}" alt="" width="480" height="320">
              <span class="product-name">${esc(p.name)}</span>
            </a>
            <span class="product-category">${esc(p.category)}</span>
            <span class="product-price">${money(p.price)}</span>
          </li>`,
        )
        .join('');
      count.textContent = `${list.length} ${list.length === 1 ? 'product' : 'products'}`;
      if (list.length === 0) {
        empty.textContent = state.query.trim()
          ? `No products match "${state.query.trim()}".`
          : 'No products in this category.';
        empty.hidden = false;
      } else {
        empty.hidden = true;
      }
    }

    function refresh() {
      loading.hidden = false;
      grid.setAttribute('aria-busy', 'true');
      clearTimeout(timer);
      timer = setTimeout(() => {
        render(filtered());
        loading.hidden = true;
        grid.removeAttribute('aria-busy');
      }, 250);
    }

    const initial = (new URLSearchParams(location.search).get('category') || '').toLowerCase();
    if (['kitchen', 'office', 'outdoor'].includes(initial)) {
      state.category = initial;
      select.value = initial;
    }
    render(filtered());

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      state.query = input.value;
      refresh();
    });
    select.addEventListener('change', () => {
      state.category = select.value;
      refresh();
    });
  }

  function loginPage() {
    const form = $('#login-form');
    const username = $('#username');
    const password = $('#password');
    const submit = $('#login-form button[type="submit"]');
    const error = $('#login-error');

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      error.hidden = true;
      const user = username.value.trim();
      const pass = password.value;
      if (!user || !pass) {
        error.textContent = 'Enter your username and password.';
        error.hidden = false;
        return;
      }
      submit.disabled = true;
      setTimeout(() => {
        submit.disabled = false;
        if (user === VALID_USER.username && pass === VALID_USER.password) {
          localStorage.setItem(USER_KEY, user);
          // M4: a successful sign-in lands on the home page instead of the account page.
          location.href = bug('M4') ? 'index.html' : 'account.html';
          return;
        }
        error.textContent = 'Invalid username or password.';
        // M3: the message is set but never shown.
        if (!bug('M3')) error.hidden = false;
      }, 300);
    });
  }

  function accountPage() {
    const user = currentUser();
    if (!user) {
      location.replace('login.html');
      return;
    }
    $('#welcome').textContent = `Welcome back, ${user}`;
    $('#orders tbody').innerHTML = ORDERS.map(
      (o) => `<tr><td>${o.number}</td><td>${o.date}</td><td>${o.items}</td><td>${money(o.total)}</td><td>${o.status}</td></tr>`,
    ).join('');
    $('#sign-out').addEventListener('click', () => {
      localStorage.removeItem(USER_KEY);
      location.href = 'index.html';
    });
  }

  function productPage() {
    const product = productById(new URLSearchParams(location.search).get('id'));
    const main = $('#product-main');
    if (!product) {
      document.title = 'Product not found | ShiftMart';
      main.innerHTML = '<h1>Product not found</h1><p><a href="index.html">Back to the shop</a></p>';
      return;
    }
    document.title = `${product.name} | ShiftMart`;
    main.innerHTML = `
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><a href="index.html">Shop</a></li>
          <li><a href="index.html?category=${product.category}">${product.category}</a></li>
          <li aria-current="page">${esc(product.name)}</li>
        </ol>
      </nav>
      <div class="product-detail">
        <img id="product-image" data-testid="product-image" src="${productImage(product)}" alt="${esc(product.name)}" width="480" height="320">
        <div class="product-info">
          <h1 class="product-title">${esc(product.name)}</h1>
          <p class="price">${money(product.price)}</p>
          <p class="description">${esc(product.blurb)}</p>
          <label for="qty">Quantity</label>
          <input id="qty" name="quantity" type="number" min="1" max="10" value="1" data-testid="quantity">
          <button id="add-to-cart" type="button">Add to cart</button>
          <p class="toast" role="status" hidden>Added to cart</p>
          <p><a href="guide.html" target="_blank" rel="noopener">Size &amp; care guide</a></p>
        </div>
      </div>`;

    const qty = $('#qty');
    const toast = $('.toast');
    let toastTimer = null;
    $('#add-to-cart').addEventListener('click', () => {
      const parsed = Number.parseInt(qty.value, 10);
      const amount = Number.isNaN(parsed) ? 1 : Math.min(10, Math.max(1, parsed));
      addToCart(product.id, amount);
      renderHeader();
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.hidden = true;
      }, 2000);
    });
    $('#product-image').addEventListener('dblclick', (event) => {
      event.currentTarget.classList.toggle('zoomed');
    });
  }

  function cartPage() {
    const table = $('#cart-table');
    const body = $('#cart-lines');
    const empty = $('#empty-cart');
    const summary = $('#cart-summary');
    const couponForm = $('#coupon-form');
    const couponInput = $('#coupon');
    const couponMessage = $('#coupon-message');

    function render() {
      const lines = readCart();
      const hasLines = lines.length > 0;
      table.hidden = !hasLines;
      summary.hidden = !hasLines;
      empty.hidden = hasLines;
      body.innerHTML = lines
        .map((line) => {
          const p = productById(line.id);
          return `
            <tr class="cart-line" data-product-id="${p.id}">
              <td class="line-name">${esc(p.name)}</td>
              <td class="line-price">${money(p.price)}</td>
              <td class="line-qty">${line.qty}</td>
              <td class="line-total">${money(p.price * line.qty)}</td>
              <td><button type="button" class="remove-line" data-product-id="${p.id}" aria-label="Remove ${esc(p.name)}">Remove</button></td>
            </tr>`;
        })
        .join('');
      const t = totals(lines);
      $('#subtotal').textContent = money(t.subtotal);
      $('#discount').textContent = `-${money(t.discount)}`;
      $('#discount').hidden = !t.coupon;
      $('.discount-row').hidden = !t.coupon;
      $('#total').textContent = money(t.total);
      renderHeader();
    }

    body.addEventListener('click', (event) => {
      const button = event.target.closest('.remove-line');
      if (!button) return;
      const id = button.dataset.productId;
      const confirmed = window.confirm(`Remove ${productById(id).name} from your cart?`);
      // M5: the line is removed when the shopper cancels, and kept when they confirm.
      const remove = bug('M5') ? !confirmed : confirmed;
      if (!remove) return;
      setTimeout(() => {
        writeCart(readCart().filter((line) => line.id !== id));
        render();
      }, 200);
    });

    couponForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const code = couponInput.value.trim().toUpperCase();
      setTimeout(() => {
        if (COUPONS[code]) {
          localStorage.setItem(COUPON_KEY, code);
          couponMessage.textContent = `Coupon ${code} applied.`;
        } else {
          localStorage.removeItem(COUPON_KEY);
          couponMessage.textContent = 'Coupon not recognised.';
        }
        render();
      }, 200);
    });

    render();
  }

  function checkoutPage() {
    const placeOrder = $('#place-order');
    const shippingError = $('#shipping-error');
    const lines = readCart();
    const t = totals(lines);
    $('#checkout-total').textContent = money(t.total);

    window.addEventListener('message', (event) => {
      if (event.origin !== location.origin) return;
      if (event.data && event.data.type === 'shiftmart:payment' && event.data.status === 'approved') {
        placeOrder.disabled = false;
      }
    });

    placeOrder.addEventListener('click', () => {
      const fields = ['#full-name', '#email', '#address', '#city', '#postcode'].map((s) => $(s).value.trim());
      const complete = fields.every(Boolean) && fields[1].includes('@');
      shippingError.hidden = complete;
      if (!complete) return;
      const number = `SM-${100000 + ((t.total * 7919) % 900000)}`;
      localStorage.setItem(ORDER_KEY, JSON.stringify({ number, total: t.total, items: cartCount() }));
      localStorage.removeItem(CART_KEY);
      localStorage.removeItem(COUPON_KEY);
      location.href = 'confirmation.html';
    });
  }

  function paymentPage() {
    const pay = $('#pay-button');
    const status = $('#payment-status');
    pay.textContent = `Pay ${money(totals(readCart()).total)}`;

    function validate(number, expiry, cvc) {
      if (!/^\d{16}$/.test(number.replace(/\s+/g, ''))) return 'Invalid card number';
      const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
      if (!match) return 'Invalid expiry date';
      const month = Number(match[1]);
      const year = 2000 + Number(match[2]);
      if (month < 1 || month > 12) return 'Invalid expiry date';
      const now = new Date();
      const expired = year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
      // M7: the expiry check is skipped.
      if (expired && !bug('M7')) return 'Card expired';
      if (!/^\d{3,4}$/.test(cvc.trim())) return 'Invalid security code';
      return null;
    }

    pay.addEventListener('click', () => {
      status.hidden = true;
      pay.disabled = true;
      setTimeout(() => {
        const problem = validate($('#card-number').value, $('#card-expiry').value, $('#card-cvc').value);
        status.textContent = problem || 'Payment approved';
        status.classList.toggle('error', Boolean(problem));
        status.hidden = false;
        if (problem) {
          pay.disabled = false;
          return;
        }
        window.parent.postMessage({ type: 'shiftmart:payment', status: 'approved' }, location.origin);
      }, 300);
    });
  }

  function confirmationPage() {
    let order = null;
    try {
      order = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
    } catch {
      order = null;
    }
    if (!order) {
      $('#confirmation').innerHTML = '<h1>No recent order</h1><p><a href="index.html">Back to the shop</a></p>';
      return;
    }
    $('#order-number').textContent = order.number;
    $('#order-total').textContent = money(order.total);
  }

  function helpPage() {
    document.querySelectorAll('.faq-question').forEach((button) => {
      button.addEventListener('click', () => {
        const answer = document.getElementById(button.getAttribute('aria-controls'));
        const open = button.getAttribute('aria-expanded') === 'true';
        button.setAttribute('aria-expanded', String(!open));
        // M8: the button reports itself as expanded but the answer stays hidden.
        if (!bug('M8')) answer.hidden = open;
      });
    });
  }

  const PAGES = {
    home: homePage,
    login: loginPage,
    account: accountPage,
    product: productPage,
    cart: cartPage,
    checkout: checkoutPage,
    payment: paymentPage,
    confirmation: confirmationPage,
    help: helpPage,
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    const page = PAGES[document.body.dataset.page];
    if (page) page();
  });
})();
