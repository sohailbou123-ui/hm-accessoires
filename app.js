// HM Accessoires — app logic
(function () {
  "use strict";

  const SHOP_BASE = window.SHOP || {};
  function loadShop() {
    try {
      const raw = localStorage.getItem("hm-shop");
      if (raw) return Object.assign({}, SHOP_BASE, JSON.parse(raw));
    } catch (e) {}
    return Object.assign({}, SHOP_BASE);
  }
  const SHOP = loadShop();
  function adminPassword() { return localStorage.getItem("hm-admin-pass") || SHOP.adminPassword || "hm2026"; }
  const CATEGORIES = window.CATEGORIES;
  const WILAYAS = window.WILAYAS;

  // ---------- State ----------
  const state = {
    theme: localStorage.getItem("hm-theme") || "dark",
    products: loadProducts(),
    cart: loadCart(),
    orders: loadOrders(),
    filters: { category: "all", search: "", sort: "newest" },
    adminAuthed: false,
    adminTab: "products",
    editingProductId: null,
  };

  // ---------- Storage helpers ----------
  function loadProducts() {
    try {
      const raw = localStorage.getItem("hm-products-v2");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return (window.SEED_PRODUCTS || []).map((p, i) => ({ ...p, image: p.image || ("images/p" + ((i % 7) + 1) + ".jpg") }));
  }
  function saveProducts() { try { localStorage.setItem("hm-products-v2", JSON.stringify(state.products)); return true; } catch (e) { return false; } }
  function loadCart() {
    try { return JSON.parse(localStorage.getItem("hm-cart") || "[]"); } catch (e) { return []; }
  }
  function saveCart() { localStorage.setItem("hm-cart", JSON.stringify(state.cart)); }
  function loadOrders() {
    try { return JSON.parse(localStorage.getItem("hm-orders") || "[]"); } catch (e) { return []; }
  }
  function saveOrders() { localStorage.setItem("hm-orders", JSON.stringify(state.orders)); }

  // ---------- Theme ----------
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    localStorage.setItem("hm-theme", state.theme);
  }
  applyTheme();

  // ---------- Emoji helper for product ----------
  function productEmoji(p) {
    const map = { bracelets: "\ud83d\udcff", rings: "\ud83d\udc8d", necklaces: "\ud83d\udc9b", earrings: "\ud83d\udc8e", sets: "\ud83c\udf38", watches: "\u231a" };
    return map[p.category] || "\u2728";
  }

  // ---------- Toast ----------
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------- Modal helpers ----------
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.hidden = false; document.body.style.overflow = "hidden"; }
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.hidden = true; document.body.style.overflow = ""; }
  }
  document.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close]");
    if (close) closeModal(close.dataset.close);
    const backdrop = e.target.classList && e.target.classList.contains("modal-backdrop");
    if (backdrop) {
      const modal = e.target.parentElement;
      if (modal && modal.id) closeModal(modal.id);
    }
    const db = e.target.classList && e.target.classList.contains("drawer-backdrop");
    if (db) closeModal("cartDrawer");
  });

  // ---------- Lightbox ----------
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }
  document.addEventListener("click", (e) => {
    const img = e.target.closest(".gallery-grid img, .reviews-shots img");
    if (img) openLightbox(img.getAttribute("src"), img.getAttribute("alt"));
  });

  // ---------- Cart ----------
  function cartCount() { return state.cart.reduce((s, c) => s + c.qty, 0); }
  function cartTotal() { return state.cart.reduce((s, c) => s + c.qty * (getProduct(c.id)?.price || 0), 0); }
  function getProduct(id) { return state.products.find(p => p.id === id); }

  function renderCartCount() {
    document.getElementById("cartCount").textContent = cartCount();
  }

  function addToCart(id, qty, color) {
    qty = qty || 1;
    const existing = state.cart.find(c => c.id === id && c.color === color);
    if (existing) existing.qty += qty;
    else state.cart.push({ id, qty, color: color || null });
    saveCart();
    renderCartCount();
    toast("أُضيف إلى السلة");
  }

  function renderCart() {
    const body = document.getElementById("cartItems");
    if (!state.cart.length) {
      body.innerHTML = '<div class="empty-state"><span>&#128722;</span><p>السلة فارغة.</p></div>';
      document.getElementById("cartTotal").textContent = "0 " + SHOP.currency;
      return;
    }
    body.innerHTML = state.cart.map(c => {
      const p = getProduct(c.id);
      if (!p) return "";
      return `<div class="cart-item">
        <div class="cart-item-thumb">${p && p.image ? `<img src="${escapeHtml(p.image)}" alt="">` : productEmoji(p)}</div>
        <div class="cart-item-info">
          <b>${escapeHtml(p.name)}</b>
          <small>${p.price} ${SHOP.currency} × ${c.qty}</small>
        </div>
        <div class="cart-item-qty">
          <button data-qty="${c.id}" data-delta="-1" data-color="${c.color || ''}">−</button>
          <span>${c.qty}</span>
          <button data-qty="${c.id}" data-delta="1" data-color="${c.color || ''}">+</button>
        </div>
        <button class="cart-item-remove" data-remove="${c.id}" data-color="${c.color || ''}" aria-label="حذف">✕</button>
      </div>`;
    }).join("");
    document.getElementById("cartTotal").textContent = cartTotal() + " " + SHOP.currency;
  }

  // ---------- Products rendering ----------
  function filteredProducts() {
    let list = state.products.slice();
    const cat = state.filters.category;
    if (cat && cat !== "all") list = list.filter(p => p.category === cat);
    const q = state.filters.search.trim().toLowerCase();
    if (q) list = list.filter(p => p.name.toLowerCase().includes(q) || (p.badge || "").toLowerCase().includes(q));
    const sort = state.filters.sort;
    if (sort === "priceAsc") list.sort((a, b) => a.price - b.price);
    else if (sort === "priceDesc") list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => b.id - a.id);
    return list;
  }

  function renderFilters() {
    const wrap = document.getElementById("filterChips");
    wrap.innerHTML = CATEGORIES.map(c =>
      `<button class="chip-filter ${state.filters.category === c.id ? "active" : ""}" data-cat="${c.id}">${c.icon} ${c.label}</button>`
    ).join("");
  }

  function renderProducts() {
    const grid = document.getElementById("productsGrid");
    const empty = document.getElementById("emptyState");
    const list = filteredProducts();
    if (!list.length) { grid.innerHTML = ""; empty.hidden = false; return; }
    empty.hidden = true;
    grid.innerHTML = list.map(p => `
      <article class="product-card" data-id="${p.id}">
        <div class="product-thumb">
          ${p.badge ? `<span class="product-badge">${escapeHtml(p.badge)}</span>` : ""}
          ${p.image ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">` : productEmoji(p)}
        </div>
        <div class="product-body">
          <div class="product-cat">${categoryLabel(p.category)}</div>
          <div class="product-name">${escapeHtml(p.name)}</div>
          <div class="product-price">
            <span class="now">${p.price} ${SHOP.currency}</span>
            ${p.oldPrice ? `<span class="old">${p.oldPrice} ${SHOP.currency}</span>` : ""}
          </div>
          <div class="product-actions">
            <button class="btn btn-ghost" data-view="${p.id}">عرض</button>
            <button class="btn btn-primary" data-add="${p.id}">أضف</button>
          </div>
        </div>
      </article>
    `).join("");
  }

  function categoryLabel(id) {
    const c = CATEGORIES.find(x => x.id === id);
    return c ? c.label : id;
  }

  // ---------- Product modal ----------
  function openProductModal(id) {
    const p = getProduct(id);
    if (!p) return;
    const body = document.getElementById("productModalBody");
    body.innerHTML = `
      <div class="product-visual">${p.image ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">` : productEmoji(p)}</div>
      <div>
        <div class="product-cat">${categoryLabel(p.category)}</div>
        <h3>${escapeHtml(p.name)}</h3>
        <div class="price">${p.price} ${SHOP.currency} ${p.oldPrice ? `<span class="old" style="font-size:14px;color:var(--muted);text-decoration:line-through;margin-inline-start:8px;">${p.oldPrice} ${SHOP.currency}</span>` : ""}</div>
        <p class="desc">اكسسوار نسائي عصري من HM Accessoires. متوفر بكميات محدودة.</p>
        ${p.colors && p.colors.length ? `<div class="color-row">${p.colors.map(c => `<span class="color-dot" style="background:${c}" data-color="${c}"></span>`).join("")}</div>` : ""}
        <div class="qty-row">
          <label>الكمية <input type="number" id="modalQty" min="1" value="1"></label>
        </div>
        <div class="product-actions">
          <button class="btn btn-gold" id="modalAddBtn" data-id="${p.id}">أضف إلى السلة</button>
          <a class="btn btn-outline" target="_blank" rel="noopener" href="https://wa.me/${SHOP.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("مرحباً، أريد طلب: " + p.name + " (" + p.price + " دج)")}">اطلبي على واتساب</a>
        </div>
      </div>
    `;
    openModal("productModal");
    document.getElementById("modalAddBtn").onclick = () => {
      const qty = parseInt(document.getElementById("modalQty").value, 10) || 1;
      addToCart(p.id, qty);
      closeModal("productModal");
    };
  }

  // ---------- Checkout ----------
  function populateWilayas() {
    const sel = document.getElementById("wilayaSelect");
    if (!sel || sel.options.length) return;
    WILAYAS.forEach(w => {
      const opt = document.createElement("option");
      opt.value = w.code;
      opt.textContent = w.code + " - " + w.name;
      sel.appendChild(opt);
    });
  }

  function updateDeliveryCost() {
    const code = parseInt(document.getElementById("wilayaSelect").value, 10);
    const type = document.getElementById("deliveryType").value;
    const w = WILAYAS.find(x => x.code === code);
    if (!w) return;
    const cost = type === "home" ? w.home : w.bureau;
    document.getElementById("deliveryCost").textContent = "سعر التوصيل: " + cost + " " + SHOP.currency;
    const total = cartTotal() + cost;
    document.getElementById("grandTotal").textContent = "الإجمالي: " + total + " " + SHOP.currency;
  }

  function renderOrderSummary() {
    const el = document.getElementById("orderSummary");
    el.innerHTML = state.cart.map(c => {
      const p = getProduct(c.id);
      if (!p) return "";
      return `<div><span>${escapeHtml(p.name)} × ${c.qty}</span><span>${p.price * c.qty} ${SHOP.currency}</span></div>`;
    }).join("") || "<div>السلة فارغة</div>";
  }

  function openCheckout() {
    if (!state.cart.length) { toast("السلة فارغة"); return; }
    populateWilayas();
    renderOrderSummary();
    updateDeliveryCost();
    document.getElementById("checkoutForm").hidden = false;
    document.getElementById("successMsg").hidden = true;
    openModal("checkoutModal");
  }

  function handleCheckoutSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const data = new FormData(form);
    const code = parseInt(data.get("wilaya"), 10);
    const w = WILAYAS.find(x => x.code === code);
    const type = data.get("deliveryType");
    const deliveryCost = type === "home" ? w.home : w.bureau;
    const items = state.cart.map(c => {
      const p = getProduct(c.id);
      return { id: c.id, name: p ? p.name : "?", qty: c.qty, price: p ? p.price : 0, color: c.color };
    });
    const order = {
      id: Date.now(),
      date: new Date().toISOString(),
      customer: {
        name: data.get("name"),
        phone: data.get("phone"),
        wilaya: w ? w.name : code,
        wilayaCode: code,
        deliveryType: type,
        address: data.get("address"),
        notes: data.get("notes"),
      },
      items,
      deliveryCost,
      total: cartTotal() + deliveryCost,
      status: "new",
    };
    state.orders.unshift(order);
    saveOrders();

    // WhatsApp message
    const lines = [];
    lines.push("طلب جديد - HM Accessoires");
    lines.push("الاسم: " + order.customer.name);
    lines.push("الهاتف: " + order.customer.phone);
    lines.push("الولاية: " + order.customer.wilaya + (type === "home" ? " (منزل)" : " (مكتب)"));
    lines.push("العنوان: " + order.customer.address);
    lines.push("--- المنتجات ---");
    items.forEach(it => lines.push(`• ${it.name} × ${it.qty} = ${it.price * it.qty} دج`));
    lines.push("التوصيل: " + deliveryCost + " دج");
    lines.push("الإجمالي: " + order.total + " دج");
    if (order.customer.notes) lines.push("ملاحظات: " + order.customer.notes);
    const msg = encodeURIComponent(lines.join("\n"));
    const wa = "https://wa.me/" + SHOP.whatsapp.replace(/\D/g, "") + "?text=" + msg;
    const waLink = document.getElementById("whatsappLink");
    // open in new tab
    window.open(wa, "_blank");

    // clear cart
    state.cart = [];
    saveCart();
    renderCartCount();
    renderCart();

    document.getElementById("checkoutForm").hidden = true;
    document.getElementById("successMsg").hidden = false;
    toast("تم إرسال الطلب");
  }

  // ---------- Admin ----------
  function renderAdmin() {
    const content = document.getElementById("adminContent");
    if (state.adminTab === "products") renderAdminProducts(content);
    else if (state.adminTab === "orders") renderAdminOrders(content);
    else renderAdminSettings(content);
  }

  function renderAdminProducts(content) {
  const editing = state.editingProductId ? state.products.find(p => p.id === state.editingProductId) : null;
  const imgVal = editing && editing.image ? editing.image : "";
  const rows = state.products.map(p => `
      <div class="admin-item">
        <div class="thumb">${p.image ? `<img src="${escapeHtml(p.image)}" alt="">` : productEmoji(p)}</div>
        <div class="info">
          <b>${escapeHtml(p.name)}</b>
          <small>${categoryLabel(p.category)} · ${p.price} ${SHOP.currency} ${p.inStock ? "" : "· نفد"}</small>
        </div>
        <div class="actions">
          <button data-edit="${p.id}">تعديل</button>
          <button data-del="${p.id}">حذف</button>
        </div>
      </div>
    `).join("");
  content.innerHTML = `
      <form class="admin-form" id="productForm">
        <div class="form-row">
          <input name="name" placeholder="اسم المنتج" required value="${escapeHtml(editing ? editing.name : "")}">
          <select name="category">${CATEGORIES.filter(c=>c.id!=="all").map(c=>`<option value="${c.id}" ${editing && editing.category===c.id?"selected":""}>${c.label}</option>`).join("")}</select>
        </div>
        <div class="form-row">
          <input name="price" type="number" placeholder="السعر" required value="${editing ? editing.price : ""}">
          <input name="oldPrice" type="number" placeholder="السعر القديم (اختياري)" value="${editing && editing.oldPrice ? editing.oldPrice : ""}">
        </div>
        <div class="form-row">
          <input name="badge" placeholder="شارة (جديد، خصم...)" value="${escapeHtml(editing && editing.badge ? editing.badge : "")}">
          <label style="flex-direction:row;align-items:center;gap:6px;"><input type="checkbox" name="inStock" ${!editing || editing.inStock ? "checked" : ""}> متوفر</label>
        </div>
        <div class="form-row">
          <input name="imageUrl" placeholder="رابط صورة (اختياري)" value="${escapeHtml(imgVal && !imgVal.startsWith("data:") ? imgVal : "")}">
          <input type="file" name="imageFile" accept="image/*">
        </div>
        <div id="imgPreview" style="display:${imgVal ? "flex" : "none"};align-items:center;gap:10px;">
          <img src="${escapeHtml(imgVal)}" alt="" style="width:60px;height:60px;object-fit:cover;border-radius:8px;border:1px solid var(--border);">
          <button type="button" class="btn btn-ghost" id="clearImg">إزالة الصورة</button>
        </div>
        <input type="hidden" name="imageData" id="imageData" value="${escapeHtml(imgVal)}">
        <div style="display:flex;gap:8px;">
          <button type="submit" class="btn btn-primary">${editing ? "حفظ التعديلات" : "+ إضافة منتج"}</button>
          ${editing ? '<button type="button" class="btn btn-ghost" id="cancelEdit">إلغاء</button>' : ""}
        </div>
      </form>
      <div class="admin-list">${rows || '<div class="empty-state"><p>لا توجد منتجات.</p></div>'}</div>
    `;
  const fileInput = content.querySelector('input[name="imageFile"]');
  const preview = content.querySelector('#imgPreview');
  const imgEl = preview ? preview.querySelector('img') : null;
  const hidden = content.querySelector('#imageData');
  if (fileInput) fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 800;
        let w = img.width, h = img.height;
        if (w > max || h > max) {
          if (w > h) { h = Math.round(h * max / w); w = max; }
          else { w = Math.round(w * max / h); h = max; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        hidden.value = dataUrl;
        if (imgEl) imgEl.src = dataUrl;
        if (preview) preview.style.display = 'flex';
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  const clearBtn = content.querySelector('#clearImg');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    hidden.value = '';
    if (imgEl) imgEl.src = '';
    if (preview) preview.style.display = 'none';
    const urlIn = content.querySelector('input[name="imageUrl"]');
    if (urlIn) urlIn.value = '';
  });
  const urlIn = content.querySelector('input[name="imageUrl"]');
  if (urlIn) urlIn.addEventListener('input', () => {
    if (!fileInput || !fileInput.files || !fileInput.files.length) {
      hidden.value = urlIn.value.trim();
      if (hidden.value) { if (imgEl) imgEl.src = hidden.value; if (preview) preview.style.display = 'flex'; }
      else { if (preview) preview.style.display = 'none'; }
    }
  });
  const form = content.querySelector('#productForm');
  if (form) form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const img = (fd.get('imageData') || '').trim() || (fd.get('imageUrl') || '').trim() || null;
    const newP = {
      id: editing ? editing.id : Date.now(),
      name: fd.get("name"),
      category: fd.get("category"),
      price: Number(fd.get("price")),
      oldPrice: fd.get("oldPrice") ? Number(fd.get("oldPrice")) : null,
      badge: fd.get("badge") || null,
      colors: editing ? (editing.colors || []) : [],
      inStock: fd.get("inStock") === "on",
      image: img,
    };
    if (editing) {
      const idx = state.products.findIndex(p => p.id === editing.id);
      if (idx >= 0) state.products[idx] = newP;
    } else {
      state.products.push(newP);
    }
    state.editingProductId = null;
    const saved = saveProducts();
    renderProducts();
    renderAdmin();
    if (saved) toast(editing ? "تم التعديل" : "تمت الإضافة");
    else toast("تعذّر الحفظ: التخزين ممتلئ. صدّر data.js أو احذف صوراً.");
  };
  const cancelBtn = content.querySelector('#cancelEdit');
  if (cancelBtn) cancelBtn.addEventListener('click', () => {
    state.editingProductId = null;
    renderAdmin();
  });
  content.querySelectorAll("[data-edit]").forEach(btn => {
    btn.onclick = () => {
      state.editingProductId = Number(btn.dataset.edit);
      renderAdmin();
    };
  });
  content.querySelectorAll("[data-del]").forEach(btn => {
    btn.onclick = () => {
      const id = Number(btn.dataset.del);
      if (!confirm("حذف هذا المنتج؟")) return;
      state.products = state.products.filter(p => p.id !== id);
      saveProducts();
      renderProducts();
      renderAdmin();
      toast("تم الحذف");
    };
  });
}

  function renderAdminOrders(content) {
    if (!state.orders.length) {
      content.innerHTML = '<div class="empty-state"><span>&#128230;</span><p>لا توجد طلبات.</p></div>';
      return;
    }
    content.innerHTML = state.orders.map(o => `
      <div class="admin-item" style="align-items:flex-start;flex-direction:column;gap:6px;">
        <div style="display:flex;gap:10px;align-items:center;width:100%;">
          <div class="thumb">&#128230;</div>
          <div class="info">
            <b>#${o.id} — ${escapeHtml(o.customer.name)}</b>
            <small>${escapeHtml(o.customer.phone)} · ${escapeHtml(o.customer.wilaya)} · ${o.customer.deliveryType === "home" ? "منزل" : "مكتب"} · ${o.total} ${SHOP.currency}</small>
          </div>
          <div class="actions">
            <button data-status="${o.id}">${o.status === "done" ? "تم" : "تحديد كتم"}</button>
          </div>
        </div>
        <div style="font-size:12px;color:var(--muted);padding-inline-start:50px;">
          ${o.items.map(it => `${escapeHtml(it.name)} × ${it.qty}`).join("، ")}
          ${o.customer.notes ? " | ملاحظات: " + escapeHtml(o.customer.notes) : ""}
        </div>
      </div>
    `).join("");
    content.querySelectorAll("[data-status]").forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.status);
        const o = state.orders.find(x => x.id === id);
        if (o) { o.status = o.status === "done" ? "new" : "done"; saveOrders(); renderAdmin(); }
      };
    });
  }

  function renderAdminSettings(content) {
  const shop = SHOP;
  content.innerHTML = `
      <div class="admin-form">
        <h4 style="margin:0 0 8px;">تغيير كلمة السر</h4>
        <div class="form-row">
          <input id="newPass" type="password" placeholder="كلمة السر الجديدة">
          <button class="btn btn-primary" id="savePass">حفظ</button>
        </div>
      </div>
      <div class="admin-form">
        <h4 style="margin:0 0 8px;">معلومات المتجر</h4>
        <div class="form-row">
          <input id="shopName" placeholder="اسم المتجر" value="${escapeHtml(shop.name || "")}">
          <input id="shopPhone" placeholder="الهاتف" value="${escapeHtml(shop.phone || "")}">
        </div>
        <div class="form-row">
          <input id="shopWhatsapp" placeholder="واتساب (بدون +)" value="${escapeHtml(shop.whatsapp || "")}">
          <input id="shopInstagram" placeholder="انستقرام (رابط)" value="${escapeHtml(shop.instagram || "")}">
        </div>
        <div class="form-row">
          <input id="shopTiktok" placeholder="تيك توك (رابط)" value="${escapeHtml(shop.tiktok || "")}">
          <input id="shopAddress" placeholder="العنوان" value="${escapeHtml(shop.address || shop.location || "")}">
        </div>
        <div class="form-row">
          <input id="shopHours" placeholder="ساعات العمل" value="${escapeHtml(shop.hours || "")}">
        </div>
        <button class="btn btn-primary" id="saveShop">حفظ معلومات المتجر</button>
      </div>
      <div class="admin-form">
        <h4 style="margin:0 0 8px;">تصدير / استيراد</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="exportData">تصدير data.js</button>
          <button class="btn btn-ghost" id="importProducts">استيراد منتجات (JSON)</button>
          <input type="file" id="importFile" accept="application/json" hidden>
        </div>
        <p style="color:var(--muted);font-size:12px;margin-top:8px;">تصدير data.js يُنشئ ملفاً جاهزاً لاستبدال data.js في المجلد ثم إعادة رفع الموقع (Netlify/Vercel). استيراد JSON يضيف منتجات من ملف.</p>
      </div>
      <div class="admin-form">
        <h4 style="margin:0 0 8px;">إعادة تعيين</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ghost" id="resetProducts">إعادة تعيين المنتجات (seed)</button>
          <button class="btn btn-ghost" id="clearOrders">مسح جميع الطلبات</button>
          <button class="btn btn-ghost" id="exportOrders">تصدير الطلبات (JSON)</button>
        </div>
      </div>
      <div class="admin-form">
        <h4 style="margin:0 0 8px;">دليل صاحب المتجر</h4>
        <details>
          <summary style="cursor:pointer;font-weight:700;">كيف أضيف منتجاً؟</summary>
          <p style="color:var(--muted);font-size:13px;margin-top:8px;">1) افتح لوحة التحكم (رابط "إدارة" في التذييل) وأدخل كلمة السر.<br>2) في تبويب "المنتجات" املأ الاسم، الفئة، السعر، واختر صورة (أو الصق رابطاً).<br>3) اضغط "+ إضافة منتج".<br>4) لتعديل منتج اضغط "تعديل"، لحذفه "حذف".</p>
        </details>
        <details style="margin-top:8px;">
          <summary style="cursor:pointer;font-weight:700;">كيف أنشر التغييرات للعملاء؟</summary>
          <p style="color:var(--muted);font-size:13px;margin-top:8px;">التعديلات في لوحة التحكم تُحفظ في متصفحك. لجعلها مرئية للعملاء:<br>1) في "الإعدادات" اضغط "تصدير data.js".<br>2) استبدل ملف data.js في مجلد الموقع بالملف المُحمّل.<br>3) أعد رفع المجلد إلى Netlify/Vercel (سحب وإفلات).<br>4) أو أرسل المجلد المحدّث إلى مطورك.</p>
        </details>
        <details style="margin-top:8px;">
          <summary style="cursor:pointer;font-weight:700;">تغيير كلمة السر</summary>
          <p style="color:var(--muted);font-size:13px;margin-top:8px;">أدخل كلمة سر جديدة في "تغيير كلمة السر" واضغط حفظ. تذكّرها! إذا نسيتها، امسح localStorage (hm-admin-pass) من المتصفح.</p>
        </details>
      </div>
    `;
  const savePassBtn = content.querySelector('#savePass');
  if (savePassBtn) savePassBtn.onclick = () => {
    const v = content.querySelector('#newPass').value.trim();
    if (!v) { toast("أدخل كلمة سر"); return; }
    localStorage.setItem('hm-admin-pass', v);
    toast("تم تغيير كلمة السر");
  };
  const saveShopBtn = content.querySelector('#saveShop');
  if (saveShopBtn) saveShopBtn.onclick = () => {
    const newShop = {
      name: content.querySelector('#shopName').value.trim(),
      phone: content.querySelector('#shopPhone').value.trim(),
      whatsapp: content.querySelector('#shopWhatsapp').value.trim(),
      instagram: content.querySelector('#shopInstagram').value.trim(),
      tiktok: content.querySelector('#shopTiktok').value.trim(),
      address: content.querySelector('#shopAddress').value.trim(),
      location: content.querySelector('#shopAddress').value.trim(),
      hours: content.querySelector('#shopHours').value.trim(),
    };
    localStorage.setItem('hm-shop', JSON.stringify(newShop));
    Object.assign(SHOP, newShop);
    toast("تم حفظ معلومات المتجر (أعد تصدير data.js للنشر)");
  };
  const exportDataBtn = content.querySelector('#exportData');
  if (exportDataBtn) exportDataBtn.onclick = () => {
    const out = "window.SHOP = " + JSON.stringify(SHOP, null, 2) + ";\n\n" +
      "window.CATEGORIES = " + JSON.stringify(CATEGORIES, null, 2) + ";\n\n" +
      "window.WILAYAS = " + JSON.stringify(WILAYAS, null, 2) + ";\n\n" +
      "window.SEED_PRODUCTS = " + JSON.stringify(state.products, null, 2) + ";\n";
    const blob = new Blob([out], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "data.js"; a.click();
    URL.revokeObjectURL(url);
    toast("تم تصدير data.js");
  };
  const importBtn = content.querySelector('#importProducts');
  const importFile = content.querySelector('#importFile');
  if (importBtn && importFile) {
    importBtn.onclick = () => importFile.click();
    importFile.onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const arr = JSON.parse(reader.result);
          if (!Array.isArray(arr)) throw new Error("not array");
          state.products = arr;
          saveProducts();
          renderProducts();
          renderAdmin();
          toast("تم الاستيراد (" + arr.length + " منتج)");
        } catch (err) {
          toast("ملف غير صالح");
        }
      };
      reader.readAsText(file);
    };
  }
  const resetBtn = content.querySelector('#resetProducts');
  if (resetBtn) resetBtn.onclick = () => {
    if (!confirm("إعادة تعيين المنتجات؟")) return;
    state.products = (window.SEED_PRODUCTS || []).map(p => ({ ...p }));
    saveProducts();
    renderProducts();
    renderAdmin();
    toast("تمت إعادة التعيين");
  };
  const clearBtn = content.querySelector('#clearOrders');
  if (clearBtn) clearBtn.onclick = () => {
    if (!confirm("مسح جميع الطلبات؟")) return;
    state.orders = [];
    saveOrders();
    renderAdmin();
    toast("تم المسح");
  };
  const exportOrdersBtn = content.querySelector('#exportOrders');
  if (exportOrdersBtn) exportOrdersBtn.onclick = () => {
    const blob = new Blob([JSON.stringify(state.orders, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "orders.json"; a.click();
    URL.revokeObjectURL(url);
  };
}

    // ---------- Escape HTML ----------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Routing ----------
  function handleRoute() {
    const hash = (location.hash || "#home").replace("#", "");
    if (hash === "admin") {
      state.adminAuthed = false;
      document.getElementById("adminLogin").hidden = false;
      document.getElementById("adminPanel").hidden = true;
      openModal("adminModal");
      location.hash = "#home";
      return;
    }
    // highlight nav
    document.querySelectorAll(".main-nav a").forEach(a => {
      const t = a.dataset.nav;
      a.classList.toggle("active", t === hash || (hash === "" && t === "home"));
    });
    // scroll to section
    const el = document.getElementById(hash) || document.getElementById("home");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  window.addEventListener("hashchange", handleRoute);

  // ---------- Events ----------
  document.getElementById("themeToggle").addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    applyTheme();
  });
  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("mainNav").classList.toggle("open");
  });
  document.getElementById("searchToggle").addEventListener("click", () => {
    const bar = document.getElementById("searchBar");
    bar.hidden = !bar.hidden;
    if (!bar.hidden) document.getElementById("searchInput").focus();
  });
  document.getElementById("searchClose").addEventListener("click", () => {
    document.getElementById("searchBar").hidden = true;
    state.filters.search = "";
    document.getElementById("searchInput").value = "";
    renderProducts();
  });
  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    renderProducts();
  });

  document.getElementById("cartToggle").addEventListener("click", () => {
    renderCart();
    openModal("cartDrawer");
  });
  document.getElementById("checkoutBtn").addEventListener("click", openCheckout);

  document.getElementById("wilayaSelect").addEventListener("change", updateDeliveryCost);
  document.getElementById("deliveryType").addEventListener("change", updateDeliveryCost);
  document.getElementById("checkoutForm").addEventListener("submit", handleCheckoutSubmit);

  // admin login
  document.getElementById("adminLoginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const pass = document.getElementById("adminPass").value;
    if (pass === adminPassword()) {
      state.adminAuthed = true;
      document.getElementById("adminLogin").hidden = true;
      document.getElementById("adminPanel").hidden = false;
      renderAdmin();
      toast("تم الدخول");
    } else {
      toast("كلمة السر خاطئة");
    }
  });
  document.querySelectorAll(".admin-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.adminTab = btn.dataset.tab;
      renderAdmin();
    });
  });

  // delegated clicks for filters, products, cart
  document.addEventListener("click", (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      state.filters.category = catBtn.dataset.cat;
      renderFilters();
      renderProducts();
      return;
    }
    const viewBtn = e.target.closest("[data-view]");
    if (viewBtn) { openProductModal(Number(viewBtn.dataset.view)); return; }
    const addBtn = e.target.closest("[data-add]");
    if (addBtn) { addToCart(Number(addBtn.dataset.add), 1); return; }
    const qtyBtn = e.target.closest("[data-qty]");
    if (qtyBtn) {
      const id = Number(qtyBtn.dataset.qty);
      const delta = Number(qtyBtn.dataset.delta);
      const color = qtyBtn.dataset.color || null;
      const item = state.cart.find(c => c.id === id && (c.color || null) === (color || null));
      if (item) {
        item.qty += delta;
        if (item.qty <= 0) state.cart = state.cart.filter(c => c !== item);
        saveCart();
        renderCart();
        renderCartCount();
      }
      return;
    }
    const remBtn = e.target.closest("[data-remove]");
    if (remBtn) {
      const id = Number(remBtn.dataset.remove);
      const color = remBtn.dataset.color || null;
      state.cart = state.cart.filter(c => !(c.id === id && (c.color || null) === (color || null)));
      saveCart();
      renderCart();
      renderCartCount();
      return;
    }
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.filters.sort = e.target.value;
    renderProducts();
  });

  // ---------- Init ----------
  populateWilayas();
  renderFilters();
  renderProducts();
  renderCartCount();
  // whatsapp links
  const waUrl = "https://wa.me/" + SHOP.whatsapp.replace(/\D/g, "");
  const waFloat = document.getElementById("waFloat");
  if (waFloat) waFloat.href = waUrl;
  const waContact = document.getElementById("whatsappLink");
  if (waContact) waContact.href = waUrl;
  const promoWa = document.getElementById("promoWhatsapp");
  if (promoWa) promoWa.href = waUrl + "?text=" + encodeURIComponent("مرحباً، أريد الاستفسار عن عرض 7 قطع بـ 4900 دج 🎁");

  // promo countdown (ends in 3 days from first visit)
  (function startCountdown() {
    const el = document.getElementById("promoCountdown");
    if (!el) return;
    const key = "hm-promo-end";
    let end = Number(localStorage.getItem(key));
    if (!end || end < Date.now()) {
      end = Date.now() + 3 * 24 * 60 * 60 * 1000;
      localStorage.setItem(key, String(end));
    }
    const hEl = document.getElementById("cdH"), mEl = document.getElementById("cdM"), sEl = document.getElementById("cdS");
    function tick() {
      const diff = Math.max(0, end - Date.now());
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (hEl) hEl.textContent = String(h).padStart(2, "0");
      if (mEl) mEl.textContent = String(m).padStart(2, "0");
      if (sEl) sEl.textContent = String(s).padStart(2, "0");
    }
    tick();
    setInterval(tick, 1000);
  })();

  // ---------- Premium 3D interactions ----------
  // Loading screen
  (function hideLoader() {
    const loader = document.getElementById("loader");
    if (!loader) return;
    const hide = () => loader.classList.add("hidden");
    if (document.readyState === "complete") setTimeout(hide, 600);
    else window.addEventListener("load", () => setTimeout(hide, 600));
  })();

  // Custom cursor
  (function initCursor() {
    const dot = document.getElementById("cursorDot");
    const ring = document.getElementById("cursorRing");
    if (!dot || !ring) return;
    let mx = 0, my = 0, rx = 0, ry = 0;
    document.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
    function loop() {
      dot.style.left = mx + "px"; dot.style.top = my + "px";
      rx += (mx - rx) * 0.15; ry += (my - ry) * 0.15;
      ring.style.left = rx + "px"; ring.style.top = ry + "px";
      requestAnimationFrame(loop);
    }
    loop();
    const hoverSel = "a, button, .product-card, .gallery-grid img, .reviews-shots img, .chip-filter, .admin-item button, input, select, textarea";
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest(hoverSel)) document.body.classList.add("cursor-hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest(hoverSel)) document.body.classList.remove("cursor-hover");
    });
  })();

  // Particles
  (function initParticles() {
    const box = document.getElementById("particles");
    if (!box) return;
    const count = 28;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div");
      p.className = "particle";
      const size = Math.random() * 3 + 1;
      p.style.width = size + "px";
      p.style.height = size + "px";
      p.style.left = Math.random() * 100 + "%";
      p.style.top = Math.random() * 100 + "%";
      p.style.animationDuration = (Math.random() * 12 + 10) + "s";
      p.style.animationDelay = (Math.random() * 10) + "s";
      box.appendChild(p);
    }
  })();

  // 3D tilt on product cards
  (function initTilt() {
    document.addEventListener("mousemove", (e) => {
      const card = e.target.closest(".product-card, .review-card, .contact-card, .about-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = "translateY(-12px) rotateX(" + (-y * 12) + "deg) rotateY(" + (x * 12) + "deg) translateZ(10px)";
    });
    document.addEventListener("mouseleave", (e) => {
      const card = e.target.closest && e.target.closest(".product-card, .review-card, .contact-card, .about-card");
      if (card) card.style.transform = "";
    }, true);
  })();

  // Scroll reveal
  (function initReveal() {
    const targets = document.querySelectorAll(".section, .promo-section, .owner-section, .store-section, .hero-copy, .hero-visual, .trust-strip, .marquee");
    targets.forEach(el => el.classList.add("reveal"));
    if (!("IntersectionObserver" in window)) { targets.forEach(el => el.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
    targets.forEach(el => io.observe(el));
  })();

  // Counter animation
  (function initCounters() {
    const counters = document.querySelectorAll(".counter");
    if (!counters.length) return;
    const animate = (el) => {
      const target = parseInt(el.dataset.target, 10);
      const duration = 1800;
      const start = performance.now();
      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.floor(eased * target).toLocaleString("ar");
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString("ar");
      }
      requestAnimationFrame(step);
    };
    if (!("IntersectionObserver" in window)) { counters.forEach(animate); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(c => io.observe(c));
  })();

  // Magnetic buttons
  (function initMagnetic() {
    document.querySelectorAll(".btn-gold, .btn-outline").forEach(btn => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = "translate(" + (x * 0.15) + "px, " + (y * 0.15) + "px) translateZ(10px)";
      });
      btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
    });
  })();

  // Hero 3D card parallax on mouse
  (function initHeroParallax() {
    const card = document.querySelector(".hero-3d-card");
    if (!card) return;
    const visual = document.querySelector(".hero-visual");
    if (!visual) return;
    visual.addEventListener("mousemove", (e) => {
      const rect = visual.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = "translateY(-18px) rotateY(" + (x * 18) + "deg) rotateX(" + (-y * 18) + "deg)";
    });
    visual.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  })();

  // ---------- Performance mode (weak devices) ----------
  (function initPerfMode() {
    const PERF_KEY = "hm-perf-mode";
    const html = document.documentElement;
    function apply(perf) {
      html.classList.toggle("perf-mode", perf);
      const btn = document.getElementById("perfToggle");
      if (btn) btn.classList.toggle("active", perf);
      // disable particles
      const box = document.getElementById("particles");
      if (box) box.style.display = perf ? "none" : "";
      // disable cursor
      const dot = document.getElementById("cursorDot");
      const ring = document.getElementById("cursorRing");
      if (dot) dot.style.display = perf ? "none" : "";
      if (ring) ring.style.display = perf ? "none" : "";
      if (perf) document.body.style.cursor = "auto";
      else document.body.style.cursor = "";
    }
    // auto-detect
    let saved = localStorage.getItem(PERF_KEY);
    let autoPerf = false;
    if (saved === null) {
      try {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) autoPerf = true;
        if (navigator.deviceMemory && navigator.deviceMemory < 2) autoPerf = true;
        if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 1) autoPerf = true;
        if (navigator.connection && navigator.connection.saveData) autoPerf = true;
      } catch (e) {}
      saved = autoPerf ? "1" : "0";
      localStorage.setItem(PERF_KEY, saved);
    }
    apply(saved === "1");
    const btn = document.getElementById("perfToggle");
    if (btn) btn.addEventListener("click", () => {
      const next = !(html.classList.contains("perf-mode"));
      localStorage.setItem(PERF_KEY, next ? "1" : "0");
      apply(next);
      toast(next ? "تم تفعيل وضع الأداء (الأجهزة الضعيفة)" : "تم إيقاف وضع الأداء");
    });
  })();




  // expose for debugging
  window.HM = { state, renderProducts, renderAdmin };
})();
