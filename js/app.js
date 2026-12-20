
/* =========================================================
   DENEXA v132 — normalización del comercio público
   ========================================================= */
const DENEXA_MENU_PARAMS = new URLSearchParams(window.location.search);
const DENEXA_MENU_BUSINESS_ID = DENEXA_MENU_PARAMS.get("business_id");
const DENEXA_MENU_BUSINESS_SLUG = DENEXA_MENU_PARAMS.get("business");

/*
  Si el panel abre ?business_id=8&business=carro-kechu-carmelo,
  el ID tiene prioridad. Esto evita caer en una portada genérica
  cuando el slug no coincide exactamente.
*/
const BUSINESS_PARAMS = new URLSearchParams(window.location.search);

const TARGET_BUSINESS_SLUG = (
  BUSINESS_PARAMS.get("business") ||
  BUSINESS_PARAMS.get("comercio") ||
  "mamma-mia"
).trim().toLowerCase();

const TARGET_BUSINESS_NAME =
  TARGET_BUSINESS_SLUG.replace(/-/g, " ");

const LOCAL_LOGO_URL =
  TARGET_BUSINESS_SLUG === "mamma-mia"
    ? "assets/mamma-mia-logo.png"
    : "";

const welcomeScreen = document.getElementById("welcomeScreen");
const enterStoreButton = document.getElementById("enterStoreButton");
const orderingStatusNotice = document.getElementById("orderingStatusNotice");
const welcomeStatusText = document.getElementById("welcomeStatusText");

const storeName = document.getElementById("storeName");
const storeNameSmall = document.getElementById("storeNameSmall");
const storeSubtitle = document.getElementById("storeSubtitle");
const storeLogo = document.getElementById("storeLogo");
const welcomeLogo = document.getElementById("welcomeLogo");
const welcomeBusinessName = document.getElementById("welcomeBusinessName");
const welcomeBusinessDescription = document.getElementById("welcomeBusinessDescription");
const welcomeButtonText = document.getElementById("welcomeButtonText");
const dailyPromoBanner = document.getElementById("dailyPromoBanner");
const dailyPromoBannerBadge = document.getElementById("dailyPromoBannerBadge");
const dailyPromoBannerTitle = document.getElementById("dailyPromoBannerTitle");
const dailyPromoBannerText = document.getElementById("dailyPromoBannerText");


const storeStatus = document.getElementById("storeStatus");

const categoryTabs = document.getElementById("categoryTabs");
const catalogContent = document.getElementById("catalogContent");

const productModal = document.getElementById("productModal");
const productModalContent = document.getElementById("productModalContent");
const closeProductButton = document.getElementById("closeProductButton");

const cartButton = document.getElementById("cartButton");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");

const cartModal = document.getElementById("cartModal");
const closeCartButton = document.getElementById("closeCartButton");
const cartItems = document.getElementById("cartItems");
const cartModalTotal = document.getElementById("cartModalTotal");
const continueOrderButton = document.getElementById("continueOrderButton");


const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");
const closeCheckoutButton = document.getElementById("closeCheckoutButton");
const customerName = document.getElementById("customerName");
const customerPhone = document.getElementById("customerPhone");
const deliveryType = document.getElementById("deliveryType");
const deliveryChoiceField = document.getElementById("deliveryChoiceField");
const deliveryModeButton = document.getElementById("deliveryModeButton");
const pickupModeButton = document.getElementById("pickupModeButton");
const fulfillmentModeNotice = document.getElementById("fulfillmentModeNotice");
const pickupInfoCard = document.getElementById("pickupInfoCard");
const pickupAddressText = document.getElementById("pickupAddressText");
const customerAddress = document.getElementById("customerAddress");
const customerReference = document.getElementById("customerReference");
const addressField = document.getElementById("addressField");
const referenceField = document.getElementById("referenceField");
const deliveryExtraFields = document.getElementById("deliveryExtraFields");
const paymentMethod = document.getElementById("paymentMethod");
const paymentFields = document.getElementById("paymentFields");
const cashAmount = document.getElementById("cashAmount");
const cashAmountField = document.getElementById("cashAmountField");
const transferInfoCard = document.getElementById("transferInfoCard");
const transferBankName = document.getElementById("transferBankName");
const transferAccountHolder = document.getElementById("transferAccountHolder");
const transferAccountNumber = document.getElementById("transferAccountNumber");
const transferCurrency = document.getElementById("transferCurrency");
const transferInstructions = document.getElementById("transferInstructions");

const customerNotes = document.getElementById("customerNotes");
const checkoutItemsCount = document.getElementById("checkoutItemsCount");
const checkoutTotal = document.getElementById("checkoutTotal");
const checkoutFormError = document.getElementById("checkoutFormError");
const confirmOrderButton = document.getElementById("confirmOrderButton");

const orderSuccessModal = document.getElementById("orderSuccessModal");
const closeSuccessButton = document.getElementById("closeSuccessButton");

const toast = document.getElementById("toast");

let business = null;
let categories = [];
let products = [];
let groups = [];
let options = [];

let currentProduct = null;
let currentQuantity = 1;
let selectedOptions = new Map();
let empanadaFlavorCounts = new Map();

let cart = [];

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function money(value) {
  const number = Number(value || 0);
  return `$${Math.round(number).toLocaleString("es-UY")}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  window.clearTimeout(showToast.timer);

  showToast.timer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

async function requestJSON(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
  const response = await fetch(
    `${SUPABASE_REST}/${path}`,
    {
      method: "GET",
      headers: supabaseHeaders(),
      signal: controller.signal
    }
  );

  const text = await response.text();

  if (!response.ok) {
    throw new Error(
      `Supabase ${response.status}: ${text || response.statusText}`
    );
  }

  if (!text.trim()) {
    return [];
  }

  return JSON.parse(text);
  } finally { clearTimeout(timer); }
}


async function insertRow(tableName, payload, returnRepresentation = true) {
  const response = await fetch(
    `${SUPABASE_REST}/${tableName}`,
    {
      method:"POST",
      headers:supabaseHeaders({
        Prefer:returnRepresentation
          ? "return=representation"
          : "return=minimal"
      }),
      body:JSON.stringify(payload)
    }
  );

  const text = await response.text();

  if (!response.ok) {
    throw new Error(
      `Supabase ${response.status}: ${text || response.statusText}`
    );
  }

  if (!returnRepresentation || !text.trim()) {
    return null;
  }

  const data = JSON.parse(text);

  return Array.isArray(data)
    ? data[0]
    : data;
}


function usesKechuTheme() {
  return document.documentElement.dataset.storeTheme === "carro-kechu-carmelo";
}

function applyOrderingStatus() {
  if (!business) {
    return;
  }

  const status =
    business.ordering_status || "open";

  const isOpen =
    status === "open";

  if (enterStoreButton) {
    enterStoreButton.disabled = !isOpen;
    enterStoreButton.classList.toggle(
      "disabled",
      !isOpen
    );

    const label =
      enterStoreButton.querySelector("span");

    if (label) {
      label.textContent =
        status === "sold_out"
          ? "Pedidos cerrados por hoy"
          : status === "closed"
            ? "Pedidos cerrados"
            : usesKechuTheme() ? "Ver menú virtual" : "Hacer mi pedido";
    }
  }

  const welcomeStatusText =
    document.getElementById("welcomeStatusText");

  if (welcomeStatusText) {
    welcomeStatusText.textContent =
      status === "sold_out"
        ? "Stock agotado por hoy"
        : status === "closed"
          ? "Pedidos cerrados"
          : "Tomando pedidos";

    const welcomeStatus =
      welcomeStatusText.closest(
        ".welcome-status"
      );

    if (welcomeStatus) {
      welcomeStatus.classList.toggle(
        "closed",
        status === "closed"
      );

      welcomeStatus.classList.toggle(
        "sold-out",
        status === "sold_out"
      );
    }
  }

  if (orderingStatusNotice) {
    if (status === "sold_out") {
      orderingStatusNotice.hidden = false;
      orderingStatusNotice.innerHTML = `
        <strong>POR HOY AGOTAMOS NUESTRO STOCK</strong>
        <span>
          ${escapeHTML(
            business.sold_out_message ||
            "Muchas gracias a todos. Nos reencontramos manana."
          )}
        </span>
      `;
    } else if (status === "closed") {
      orderingStatusNotice.hidden = false;
      orderingStatusNotice.innerHTML = `
        <strong>PEDIDOS CERRADOS</strong>
        <span>
          En este momento no estamos tomando nuevos pedidos.
        </span>
      `;
    } else {
      orderingStatusNotice.hidden = true;
      orderingStatusNotice.innerHTML = "";
    }
  }
}


function orderingIsOpen() {
  return (
    business &&
    business.active !== false &&
    (business.ordering_status || "open") === "open"
  );
}

function closeOrderingModals() {
  if (productModal?.classList.contains("open")) {
    closeProductModal();
  }

  if (cartModal?.classList.contains("open")) {
    closeCartModal();
  }

  if (checkoutModal?.classList.contains("open")) {
    closeCheckoutModal();
  }
}

function showOrderingClosedMessage() {
  const status =
    business?.ordering_status || "closed";

  showToast(
    status === "sold_out"
      ? "Por hoy agotamos nuestro stock. No estamos tomando mas pedidos."
      : "En este momento no estamos tomando pedidos."
  );
}

let statusRefreshPending = null;
let statusCheckedAt = 0;
let statusRefreshFailed = false;
function refreshOrderingStatusFromSupabase() {
  if (statusRefreshPending) return statusRefreshPending;
  statusRefreshPending = readOrderingStatusFromSupabase().finally(() => {
    statusRefreshPending = null;
  });
  return statusRefreshPending;
}
async function readOrderingStatusFromSupabase() {
  if (!business?.id) {
    return false;
  }

  try {
    const rows =
      await requestJSON(
        `businesses?id=eq.${encodeURIComponent(business.id)}&select=id,ordering_status,sold_out_message,promo_active,promo_expires_at,promo_badge,promo_title,promo_text,promo_rule_type,promo_target_type,promo_target_id,promo_target_product_ids,promo_discount_percent,promo_fixed_price,promo_trigger_qty,promo_reward_product_id,promo_reward_qty,promo_repeat,payment_bank_name,payment_account_holder,payment_account_number,payment_currency,payment_instructions,active`
      );

    const fresh =
      Array.isArray(rows)
        ? rows[0]
        : null;

    if (!fresh) {
      return orderingIsOpen();
    }

    statusCheckedAt = Date.now();
    statusRefreshFailed = false;
    const previousPromoPricing = promoPricingSignature();
    const previousStatus =
      business.ordering_status || "open";

    business.ordering_status =
      fresh.ordering_status || "open";

    business.sold_out_message =
      fresh.sold_out_message ??
      business.sold_out_message;

    business.active =
      fresh.active ?? business.active;

    business.promo_expires_at = fresh.promo_expires_at ?? null;
    business.promo_active = Boolean(fresh.promo_active && (fresh.promo_rule_type !== "fixed_price" || !fresh.promo_expires_at || Date.now() < Date.parse(fresh.promo_expires_at)));

    business.promo_badge =
      fresh.promo_badge ??
      business.promo_badge;

    business.promo_title =
      fresh.promo_title ??
      business.promo_title;

    business.promo_text =
      fresh.promo_text ??
      business.promo_text;
    business.promo_rule_type = fresh.promo_rule_type ?? business.promo_rule_type;
    business.promo_target_type = fresh.promo_target_type ?? business.promo_target_type;
    business.promo_target_id = fresh.promo_target_id ?? business.promo_target_id;
    business.promo_target_product_ids = fresh.promo_target_product_ids ?? business.promo_target_product_ids;
    business.promo_discount_percent = fresh.promo_discount_percent ?? business.promo_discount_percent;
    business.promo_fixed_price = fresh.promo_fixed_price ?? null;
    business.promo_trigger_qty = fresh.promo_trigger_qty ?? business.promo_trigger_qty;
    business.promo_reward_product_id = fresh.promo_reward_product_id ?? business.promo_reward_product_id;
    business.promo_reward_qty = fresh.promo_reward_qty ?? business.promo_reward_qty;
    business.promo_repeat = fresh.promo_repeat ?? business.promo_repeat;
    if (previousPromoPricing !== promoPricingSignature()) {
      repriceFixedPromoCart();
      renderCatalog();
      if (currentProduct) refreshPrice();
      updateCartBar();
      if (cartModal.classList.contains("open")) renderCart();
      if (checkoutModal.classList.contains("open")) checkoutTotal.textContent = money(cartGrandTotal());
    }
    business.payment_bank_name =
      fresh.payment_bank_name ??
      business.payment_bank_name;

    business.payment_account_holder =
      fresh.payment_account_holder ??
      business.payment_account_holder;

    business.payment_account_number =
      fresh.payment_account_number ??
      business.payment_account_number;

    business.payment_currency =
      fresh.payment_currency ??
      business.payment_currency;

    business.payment_instructions =
      fresh.payment_instructions ??
      business.payment_instructions;


    applyDailyPromo();

    applyOrderingStatus();

    if (storeStatus) {
      const status =
        business.ordering_status || "open";

      const label =
        status === "sold_out"
          ? "Stock agotado"
          : status === "closed"
            ? "Pedidos cerrados"
            : "Tomando pedidos";

      storeStatus.innerHTML = `
        <span class="status-dot"></span>
        <span>${label}</span>
      `;

      storeStatus.classList.toggle(
        "closed",
        status !== "open"
      );
    }

    if (
      previousStatus === "open" &&
      business.ordering_status !== "open"
    ) {
      closeOrderingModals();
      showOrderingClosedMessage();
    }

    return orderingIsOpen();
  } catch (error) {
    statusRefreshFailed = true;
    console.error(
      "Error verificando estado de pedidos:",
      error
    );

    return orderingIsOpen();
  }
}

async function requireOrderingOpen({ fresh = false } = {}) {
  const kechu = business?.slug === "carro-kechu-carmelo";
  // Browsing and adding to the local cart never wait for the mobile network.
  // Confirmation always checks the live state before saving an order.
  let isOpen;
  if (kechu && !fresh) {
    isOpen = orderingIsOpen();
    if (Date.now() - statusCheckedAt > 5000) refreshOrderingStatusFromSupabase();
  } else {
    isOpen = await refreshOrderingStatusFromSupabase();
    if (fresh && statusRefreshFailed) throw new Error("ORDER_STATUS_NETWORK");
  }
  if (!isOpen) {
    showOrderingClosedMessage();
    return false;
  }
  return true;
}


function ensureDenexaPoweredFooter() {
  if (document.getElementById("denexaPoweredFooter")) {
    return;
  }

  const footer = document.createElement("footer");
  footer.id = "denexaPoweredFooter";
  footer.className = "denexa-powered-footer";
  if (usesKechuTheme()) {
    footer.classList.add("kechu-denexa-credit");
    footer.innerHTML = `
      <p>Menú elaborado por</p>
      <img src="sauce/assets/denexa-logo.webp" alt="DENEXA" width="134" height="56" loading="lazy">
      <p>Plataforma de pedidos para comercios</p>
      <p>Conocenos</p>
      <a href="https://www.instagram.com/dnexa.uy/" target="_blank" rel="noopener">Instagram · @dnexa.uy</a>
    `;
  } else {
    footer.innerHTML = `
      <div class="denexa-powered-inner">
        <span class="denexa-powered-label">POWERED BY</span>
        <div class="denexa-powered-row">
          <img class="denexa-powered-logo" src="assets/denexa-logo.png" alt="DENEXA Pedidos Online">
          <div class="denexa-powered-copy">
            <strong>DENEXA</strong>
            <span>Plataforma de pedidos para comercios <span class="denexa-country-flag" aria-label="Uruguay">&#127482;&#127486;</span></span>
          </div>
        </div>
        <div class="denexa-powered-meta">
          <span>SIMPLE</span><i>|</i><span>RÁPIDO</span><i>|</i><span>SEGURO</span>
        </div>
        <div class="denexa-powered-country" aria-label="Uruguay">&#127482;&#127486;</div>
      </div>
    `;
  }

  const shell =
    document.getElementById("appShell") ||
    document.body;

  shell.appendChild(footer);
}


async function loadStore() {
  catalogContent.innerHTML =
    '<div class="loading-card">Cargando el men\u00fa...</div>';

  try {
    const businesses = await requestJSON(
      "businesses?select=id,name,slug,phone,address,logo_url,primary_color,secondary_color,accent_color,hero_title,hero_description,hero_image_url,welcome_button_text,promo_active,promo_expires_at,promo_badge,promo_title,promo_text,promo_rule_type,promo_target_type,promo_target_id,promo_target_product_ids,promo_discount_percent,promo_fixed_price,promo_trigger_qty,promo_reward_product_id,promo_reward_qty,promo_repeat,payment_bank_name,payment_account_holder,payment_account_number,payment_currency,payment_instructions,delivery_enabled,pickup_enabled,pickup_address,active,ordering_status,sold_out_message"
    );

    business =
      (
        DENEXA_MENU_BUSINESS_ID
          ? businesses.find(
              (item) =>
                String(item.id) ===
                String(DENEXA_MENU_BUSINESS_ID)
            )
          : null
      ) ||
      businesses.find(
        (item) =>
          normalizeText(item.slug) === normalizeText(TARGET_BUSINESS_SLUG)
      ) ||
      businesses.find(
        (item) =>
          normalizeText(item.name) === normalizeText(TARGET_BUSINESS_NAME)
      );

    if (!business) {
      throw new Error(
        `No se encontr\u00f3 el comercio "${TARGET_BUSINESS_SLUG}".`
      );
    }

    if (business.promo_rule_type === "fixed_price" && business.promo_expires_at && Date.now() >= Date.parse(business.promo_expires_at)) business.promo_active = false;

    document.documentElement.dataset.storeTheme =
      String(business?.slug || "")
        .trim()
        .toLowerCase();

    applyBusinessBranding();
    document.documentElement.classList.remove("branding-loading");
    ensureDenexaPoweredFooter();
    applyDailyPromo();
    applyOrderingStatus();
    configureFulfillmentOptions();

    const [
      allCategories,
      allProducts,
      allGroups,
      allOptions
    ] = await Promise.all([
      requestJSON(
        `categories?business_id=eq.${encodeURIComponent(business.id)}&select=id,business_id,name,active,sort_order`
      ),
      requestJSON(
        `products?business_id=eq.${encodeURIComponent(business.id)}&select=id,business_id,category_id,name,description,price,image_url,featured,active,available,sort_order,old_price`
      ),
      requestJSON(
        "product_option_groups?select=id,product_id,name,selection_type,required,max_select,sort_order,active"
      ),
      requestJSON(
        "product_options?select=id,group_id,name,price_delta,sort_order,active,depends_on_option_id"
      )
    ]);

    categories = allCategories
      .filter(
        (item) =>
          String(item.business_id) === String(business.id) &&
          item.active !== false
      )
      .sort(sortByOrderThenId);

    products = allProducts
      .filter(
        (item) =>
          String(item.business_id) === String(business.id) &&
          item.active !== false
      )
      .sort(sortByOrderThenId);

    const productIds = new Set(
      products.map((item) => String(item.id))
    );

    groups = allGroups
      .filter(
        (item) =>
          productIds.has(String(item.product_id)) &&
          item.active !== false
      )
      .sort(sortByOrderThenId);

    const groupIds = new Set(
      groups.map((item) => String(item.id))
    );

    options = allOptions
      .filter(
        (item) =>
          groupIds.has(String(item.group_id)) &&
          item.active !== false
      )
      .sort(sortByOrderThenId);

    applyDailyPromo();
    renderCatalog();
    restoreCart();

  } catch (error) {
    document.documentElement.classList.remove("branding-loading");
    console.error("Error cargando tienda:", error);

    catalogContent.innerHTML = `
      <div class="error-card">
        No se pudo cargar el men\u00fa de Mamma Mia.
        Revis\u00e1 la conexi\u00f3n con Supabase.
      </div>
    `;

    storeStatus.textContent = "No disponible";
    storeStatus.classList.add("closed");
  }
}

function sortByOrderThenId(a, b) {
  const orderDiff =
    Number(a.sort_order || 0) -
    Number(b.sort_order || 0);

  if (orderDiff !== 0) {
    return orderDiff;
  }

  return Number(a.id || 0) - Number(b.id || 0);
}

function hexToDark(hex, factor = 0.62) {
  const value =
    /^#[0-9a-f]{6}$/i.test(
      String(hex || "")
    )
      ? String(hex).slice(1)
      : "0B43A0";

  const r =
    Math.round(
      parseInt(value.slice(0,2),16) *
      factor
    );

  const g =
    Math.round(
      parseInt(value.slice(2,4),16) *
      factor
    );

  const b =
    Math.round(
      parseInt(value.slice(4,6),16) *
      factor
    );

  return (
    "#" +
    [r,g,b]
      .map(
        (n) =>
          n
            .toString(16)
            .padStart(2,"0")
      )
      .join("")
  );
}

function safeBrandColor(
  value,
  fallback
) {
  return /^#[0-9a-f]{6}$/i.test(
    String(value || "")
  )
    ? String(value)
    : fallback;
}



function promoDestinationCategoryId() {
  const explicitPromoCategory =
    categories.find((category) => {
      const name = normalizeText(category?.name || "");
      return (
        name === "promo" ||
        name === "promos" ||
        name.includes("promo del dia") ||
        name.includes("promocion")
      );
    });

  if (explicitPromoCategory) {
    return String(explicitPromoCategory.id);
  }

  const targetId = String(business?.promo_target_id || "");

  if (business?.promo_target_type === "category" && targetId) {
    const category = categories.find(
      (item) => String(item.id) === targetId
    );
    if (category) return String(category.id);
  }

  if (business?.promo_target_type === "products" && Array.isArray(business.promo_target_product_ids)) {
    const product = products.find(item => business.promo_target_product_ids.map(String).includes(String(item.id)));
    if (product?.category_id != null) return String(product.category_id);
  }

  if (business?.promo_target_type === "product" && targetId) {
    const product = products.find(
      (item) => String(item.id) === targetId
    );
    if (product?.category_id != null) {
      return String(product.category_id);
    }
  }

  return categories[0]?.id != null
    ? String(categories[0].id)
    : "";
}

function goToPromoProducts() {
  const promoProduct = business?.promo_target_type === "product"
    ? products.find((product) => String(product.id) === String(business?.promo_target_id))
    : business?.promo_target_type === "products"
      ? products.find(product => (business?.promo_target_product_ids || []).map(String).includes(String(product.id)))
      : null;
  const categoryId = promoProduct?.category_id != null
    ? String(promoProduct.category_id)
    : promoDestinationCategoryId();
  if (!categoryId) return;

  const target = document.getElementById(`category-${categoryId}`);
  if (!target) return;

  categoryTabs
    ?.querySelectorAll(".category-tab")
    .forEach((tab) => {
      tab.classList.toggle(
        "active",
        String(tab.dataset.categoryId) === categoryId
      );
    });

  if (target.tagName === "DETAILS") {
    target.open = true;
    kechuExpandedCategories.add(String(categoryId));
  }

  const productCard = promoProduct
    ? Array.from(target.querySelectorAll(".product-card")).find(
        (card) => String(card.dataset.productId) === String(promoProduct.id)
      )
    : null;
  const destination = productCard || target;

  if (business?.slug === "carro-kechu-carmelo") {
    document.querySelectorAll(".promo-jump-highlight").forEach((card) => {
      card.classList.remove("promo-jump-highlight");
      card.querySelector(".promo-jump-label")?.remove();
      card.removeAttribute("aria-describedby");
    });
    if (productCard) {
      const label = document.createElement("span");
      label.className = "promo-jump-label";
      label.id = "kechuPromoSelectedLabel";
      label.textContent = "★ ESTA ES LA PROMO DEL DÍA";
      label.setAttribute("role", "status");
      productCard.querySelector(".product-info")?.prepend(label);
      productCard.setAttribute("aria-describedby", label.id);
      // Dos cuadros permiten reiniciar el efecto al volver a tocar Ver promo.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (productCard.isConnected) productCard.classList.add("promo-jump-highlight");
      }));
    }
  }

  // Espera a que el navegador despliegue la categoría antes de ubicar el producto.
  requestAnimationFrame(() => {
    destination.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    if (productCard) productCard.focus({ preventScroll: true });
  });
}


let kechuPromoLineObserver;
// Recortes de las fotos reales actuales: una foto nueva no hereda un recorte viejo.
function kechuPromoProductPhoto(product) {
  const photos = {
    "1793098169667-b2saanhd.jpg": "assets/kechu/promos/product-11.webp",
    "1787549442730-tp2r5dqn.jpg": "assets/kechu/promos/product-12.webp",
    "1787549762890-q33ysu8a.jpg": "assets/kechu/promos/product-14.webp",
    "1787555012550-g3nii1xk.jpg": "assets/kechu/promos/product-16.webp",
    "1793230595814-htq7eck9.jpg": "assets/kechu/promos/product-17.webp",
    "1793332351054-u6j3b3j2.jpg": "assets/kechu/promos/product-18.webp",
    "1793321100070-b4f2dli0.jpg": "assets/kechu/promos/product-19.webp",
    "1793098253191-9vgjzber.jpg": "assets/kechu/promos/product-20.webp",
    "1793236030705-08ulkgym.jpg": "assets/kechu/promos/product-21.webp",
    "1788822842209-ymy4iayd.jpg": "assets/kechu/promos/product-23.webp",
    "1788822966583-bryzxp9w.jpg": "assets/kechu/promos/product-24.webp",
    "1792729782210-po5xt9ys.jpg": "assets/kechu/promos/product-25.webp",
    "1792729816885-0urpdfis.jpg": "assets/kechu/promos/product-26.webp",
    "1792729865053-ht7g14rq.jpg": "assets/kechu/promos/product-26.webp",
    "1792729903113-gbe6tl0u.jpg": "assets/kechu/promos/product-28.webp",
    "1793236054470-oyen2dv9.jpg": "assets/kechu/promos/product-29.webp",
    "1788825116915-l3ts8g82.jpg": "assets/kechu/promos/product-30.webp",
    "1792730209046-ryy4g54i.jpg": "assets/kechu/promos/product-32.webp",
    "1792730194418-vuf6m51f.jpg": "assets/kechu/promos/product-33.webp",
    "1792730180235-5d5e9vum.jpg": "assets/kechu/promos/product-34.webp",
    "1793230653682-n2y9bx5k.jpg": "assets/kechu/promos/product-35.webp",
    "1787554933935-pkszrt1y.jpg": "assets/kechu/promos/product-36.webp",
    "1793315726218-qf06loqd.jpg": "assets/kechu/promos/product-37.webp",
    "1787549674626-as4lht2t.jpg": "assets/kechu/promos/product-38.webp",
    "1793098507184-jm4kd1rn.jpg": "assets/kechu/promos/product-41.webp",
    "1793098470668-nm6ztpzc.jpg": "assets/kechu/promos/product-41.webp"
};
  const source = String(product?.image_url || "").trim().split(/[?#]/)[0];
  return photos[source.slice(source.lastIndexOf("/") + 1)] || String(product?.image_url || "").trim();
}

function updateDailyPromoImage() {
  let image = document.getElementById("dailyPromoBannerImage");
  if (business?.slug !== "carro-kechu-carmelo" || !business?.promo_active) {
    image?.remove();
    return;
  }

  const targetId = String(business.promo_target_id ?? "");
  const candidates = products.filter((product) => {
    if (product.active === false || !kechuPromoProductPhoto(product)) return false;
    if (business.promo_target_type === "products") return (business.promo_target_product_ids || []).map(String).includes(String(product.id));
    if (business.promo_target_type === "product") return String(product.id) === targetId;
    if (business.promo_target_type === "category") return String(product.category_id) === targetId;
    return false;
  });
  // Try available products first, then other photos from this same offer.
  const ordered = [...candidates.filter(item => item.available !== false),
    ...candidates.filter(item => item.available === false)];
  const choices = ordered.flatMap(item => {
    const cutout = kechuPromoProductPhoto(item);
    const original = String(item.image_url || "").trim();
    return [...new Set([cutout, original])].filter(Boolean)
      .map(src => ({ src, name: item.name }));
  });
  if (!choices.length) {
    image?.remove();
    return;
  }
  const selection = JSON.stringify(choices);
  if (image?.dataset.selection === selection) return;
  image?.remove();
  image = document.createElement("img");
  image.id = "dailyPromoBannerImage";
  image.dataset.selection = selection;
  image.hidden = true;
  image.decoding = "async";
  dailyPromoBannerTitle.after(image);
  let index = 0;
  function showNextPhoto() {
    const choice = choices[index++];
    if (!choice) {
      image.remove();
      return;
    }
    image.alt = choice.name || "Producto en promoción";
    image.src = choice.src;
  }
  image.onload = () => { image.hidden = false; };
  image.onerror = showNextPhoto;
  showNextPhoto();
}

function fitKechuPromoLine() {
  const line = dailyPromoBannerTitle?.querySelector(".kechu-promo-line-copy");
  if (!line || !dailyPromoBannerTitle.clientWidth) return;
  const scale = Math.min(1, dailyPromoBannerTitle.clientWidth / Math.max(1, line.offsetWidth));
  line.style.transform = `scaleX(${scale})`;
}

function applyDailyPromo() {
  if (!dailyPromoBanner) {
    return;
  }

  updateDailyPromoImage();

  const active =
    business?.promo_active === true;

  const title =
    String(
      business?.promo_title || ""
    ).trim();

  const text =
    String(
      business?.promo_text || ""
    ).trim();

  if (
    !active ||
    !title ||
    !text
  ) {
    dailyPromoBanner.hidden = true;
    dailyPromoBanner.classList.remove(
      "is-visible"
    );
    return;
  }

  dailyPromoBannerBadge.textContent =
    String(
      business?.promo_badge ||
      "PROMO DEL DÍA"
    ).trim();

  dailyPromoBannerTitle.textContent =
    title;

  dailyPromoBannerText.textContent =
    text;

  if (business?.slug === "carro-kechu-carmelo") {
    const copy = `${title} ${text}`.replace(/\s+/g, " ").trim();
    const amounts = [...copy.matchAll(/(?:UYU\s*|U\$S\s*|US\s*)?\$\s*\d[\d.,]*(?:\s*UYU)?/gi)];
    const amount = amounts.at(-1);
    const line = document.createElement("span");
    line.className = "kechu-promo-line-copy";
    line.textContent = amount
      ? `${copy.slice(0, amount.index)} ${copy.slice(amount.index + amount[0].length)}`.replace(/\s+/g, " ").trim()
      : copy;
    dailyPromoBannerTitle.replaceChildren(line);
    if (!kechuPromoLineObserver && typeof ResizeObserver !== "undefined") {
      kechuPromoLineObserver = new ResizeObserver(fitKechuPromoLine);
      kechuPromoLineObserver.observe(dailyPromoBannerTitle);
      document.fonts?.ready.then(fitKechuPromoLine);
    }
    requestAnimationFrame(fitKechuPromoLine);
    dailyPromoBannerText.textContent = amount ? amount[0].trim() : "";
    const button = document.getElementById("promoJumpButton");
    if (button) button.textContent = "VER PROMO →";
  }

  dailyPromoBanner.hidden = false;

  requestAnimationFrame(
    () => {
      dailyPromoBanner.classList.add(
        "is-visible"
      );
    }
  );
}

function applyBusinessBranding() {
  const name =
    business.name || "Comercio";

  const primary =
    safeBrandColor(
      business.primary_color,
      "#0B43A0"
    );

  const secondary =
    safeBrandColor(
      business.secondary_color,
      "#0E5BD8"
    );

  const accent =
    safeBrandColor(
      business.accent_color,
      "#F4C565"
    );

  const dark =
    hexToDark(primary,.60);

  const deep =
    hexToDark(primary,.42);

  if (String(business?.slug || "").toLowerCase() === "carro-kechu-carmelo") {
    storeName.innerHTML = `
      <span class="kechu-brand-carro">CARRO</span>
      <span class="kechu-brand-kechu">KECHU</span>
      <span class="kechu-brand-carmelo">CARMELO</span>
    `;
  } else {
    storeName.textContent = name;
  }

  storeNameSmall.textContent = name;
  document.title =
    `${name} | Pedidos`;

  document.documentElement.style.setProperty(
    "--primary",
    primary
  );

  document.documentElement.style.setProperty(
    "--primary-2",
    secondary
  );

  document.documentElement.style.setProperty(
    "--primary-dark",
    dark
  );

  document.documentElement.style.setProperty(
    "--primary-deep",
    deep
  );

  document.documentElement.style.setProperty(
    "--accent",
    accent
  );

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      primary
    );

  const logoUrl =
    business.logo_url ||
    LOCAL_LOGO_URL;

  if (logoUrl) {
    storeLogo.innerHTML = `
      <img
        src="${escapeHTML(logoUrl)}"
        alt="${escapeHTML(name)}"
      >
    `;

    if (welcomeLogo) {
      const mobileKechu =
        window.matchMedia("(max-width: 899px)").matches &&
        (
          normalizeText(business.slug).includes("kechu") ||
          normalizeText(business.name).includes("kechu")
        );

      if (mobileKechu) {
        welcomeLogo.hidden = true;
        welcomeLogo.removeAttribute("src");
        welcomeLogo.alt = "";
      } else {
        welcomeLogo.hidden = false;
        welcomeLogo.src = logoUrl;
        welcomeLogo.alt = name;
      }
    }
  } else {
    storeLogo.textContent =
      name.slice(0, 2).toUpperCase();

    if (welcomeLogo) {
      welcomeLogo.hidden = true;
      welcomeLogo.removeAttribute("src");
      welcomeLogo.alt = "";
    }
  }

  document.title = `${name} | Pedidos`;

  const welcomeSection = document.getElementById("welcomeScreen");
  if (welcomeSection) {
    welcomeSection.setAttribute(
      "aria-label",
      `Bienvenida a ${name}`
    );
  }

  const successCopy = document.querySelector(".success-copy");
  if (successCopy) {
    successCopy.textContent =
      `${name} recibió tu pedido correctamente. Ya podés volver al menú.`;
  }

  if (welcomeBusinessName) {
    if (String(business?.slug || "").toLowerCase() === "carro-kechu-carmelo") {
      welcomeBusinessName.innerHTML = `
        <span class="welcome-kechu-carro">CARRO</span>
        <span class="welcome-kechu-main">KECHU</span>
        <span class="welcome-kechu-carmelo">CARMELO</span>
      `;
    } else {
      welcomeBusinessName.textContent = business.hero_title || name;
    }
  }

  if (welcomeBusinessDescription) {
    welcomeBusinessDescription.textContent =
      business.hero_description ||
      "Elegí lo que más te guste y armá tu pedido.";
  }

  if (welcomeButtonText) {
    welcomeButtonText.textContent =
      usesKechuTheme()
        ? "Ver menú virtual"
        : business.welcome_button_text || "Hacer mi pedido";
  }

  if (welcomeScreen) {
    const rawHeroImage =
      business.hero_image_url || "";

    const isKechu =
      normalizeText(business.slug).includes("kechu") ||
      normalizeText(business.name).includes("kechu");

    const isMobile =
      window.matchMedia("(max-width: 899px)").matches;

    /*
      v137:
      El archivo hero_image_url que quedó guardado en Kechu es la imagen
      DENEXA que en Android estaba cubriendo toda la portada.
      En PC se conserva el fondo personalizado.
      En móvil Kechu usamos la portada normal, estable y completa.
    */
    const heroImage =
      isKechu && isMobile
        ? ""
        : rawHeroImage;

    /*
      v138 DEFINITIVO:
      En móvil Carro Kechu no utiliza NINGUNA imagen remota en la portada.
      Esto elimina de raíz la imagen DENEXA gigante que Android seguía
      mostrando por logo_url/hero_image_url/caché.
    */
    if (isKechu && isMobile) {
      welcomeScreen.classList.remove("has-custom-hero");
      welcomeScreen.style.setProperty(
        "background-image",
        "none",
        "important"
      );
      welcomeScreen.style.setProperty(
        "background",
        "#050505",
        "important"
      );

      const welcomeLogoWrap =
        document.querySelector(
          "#welcomeScreen .welcome-logo-wrap"
        );

      if (welcomeLogoWrap) {
        welcomeLogoWrap.style.setProperty(
          "display",
          "none",
          "important"
        );
      }

      if (welcomeLogo) {
        welcomeLogo.hidden = true;
        welcomeLogo.removeAttribute("src");
        welcomeLogo.style.setProperty(
          "display",
          "none",
          "important"
        );
      }
    }

    welcomeScreen.classList.toggle(
      "has-custom-hero",
      Boolean(heroImage)
    );

    if (heroImage) {
      welcomeScreen.style.setProperty(
        "--custom-hero-image",
        `url("${heroImage.replaceAll('"','%22')}")`
      );
    } else {
      welcomeScreen.style.removeProperty(
        "--custom-hero-image"
      );
    }
  }

  const isClosed =
    business.active === false;

  storeStatus.innerHTML = `
    <span class="status-dot"></span>
    <span>${isClosed ? "Cerrado" : "Tomando pedidos"}</span>
  `;

  storeStatus.classList.toggle(
    "closed",
    isClosed
  );

  welcomeStatusText.textContent =
    isClosed
      ? "Cerrado en este momento"
      : "Tomando pedidos";

  if (business.address) {
    storeSubtitle.textContent =
      `${business.address} · Elegí tus favoritos y armá tu pedido.`;
  }
}


function activePromoRuleType(){
  return business?.promo_active===true ? (business.promo_rule_type||"announcement") : "announcement";
}

function productMatchesPromo(product){
  if(!product || business?.promo_active!==true) return false;
  const target=String(business?.promo_target_id??"");
  if (business?.promo_target_type==="products") {
    return (business.promo_target_product_ids || []).map(String).includes(String(product.id));
  }
  if(!target) return false;
  return business?.promo_target_type==="product"
    ? String(product.id)===target
    : String(product.category_id)===target;
}

function percentPromoForProduct(product){
  if(activePromoRuleType()!=="percent" || !productMatchesPromo(product)) return 0;
  return Math.min(100,Math.max(0,Number(business?.promo_discount_percent||0)));
}

function applyPercentDiscount(amount,product){
  const value=Number(amount||0);
  const percent=percentPromoForProduct(product);
  return percent>0 ? Math.round(value*(1-percent/100)) : value;
}

function productById(id){
  return products.find(x=>String(x.id)===String(id))||null;
}


function promoPricingSignature() {
  return JSON.stringify([
    business?.promo_active, business?.promo_rule_type,
    business?.promo_target_type, business?.promo_target_id,
    business?.promo_target_product_ids, business?.promo_fixed_price, business?.promo_discount_percent,
    business?.promo_trigger_qty, business?.promo_reward_product_id,
    business?.promo_reward_qty, business?.promo_repeat
  ]);
}

function specialPromoPrice(product) {
  if (activePromoRuleType() !== "fixed_price" || !productMatchesPromo(product)) return null;
  return configuredPromoPrice();
}

function giftPromoFixedPrice(product) {
  if (activePromoRuleType() !== "gift" || !productMatchesPromo(product)) return null;
  return configuredPromoPrice();
}

function configuredPromoPrice() {
  const raw = business?.promo_fixed_price;
  if (raw === null || raw === undefined || raw === "") return null;
  const price = Number(raw);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

// Kechu's burger-and-fries offer is optional for each cart line.
let currentGiftChoice = null;
function optionalFriesPromo(product) {
  if (business?.slug !== "carro-kechu-carmelo" || giftPromoFixedPrice(product) === null) return false;
  const reward = productById(business?.promo_reward_product_id);
  return /frita/.test(normalizeText(reward?.name || ""));
}
function itemWantsGift(item) {
  return item.giftChoice !== "without";
}
function promoBasePrice(amount, product) {
  if (optionalFriesPromo(product)) {
    return currentGiftChoice === "with" ? giftPromoFixedPrice(product) : Number(amount || 0);
  }
  return specialPromoPrice(product) ?? giftPromoFixedPrice(product) ?? applyPercentDiscount(amount, product);
}
function renderGiftChoice(product) {
  if (!optionalFriesPromo(product)) return "";
  return `<fieldset class="option-group"><legend>¿La querés con fritas?</legend>
    <label class="option-row"><input type="radio" name="giftChoice" value="without"> Sin fritas — ${money(product.price)}</label>
    <label class="option-row"><input type="radio" name="giftChoice" value="with"> Con fritas — ${money(giftPromoFixedPrice(product))}</label>
    <small>Precio por hamburguesa. Los extras se cobran aparte.</small></fieldset>`;
}

// Recompute from the original prices so reopening the cart never applies an offer twice.
function repriceFixedPromoCart() {
  let changed = false;
  cart.forEach(item => {
    const product = productById(item.productId);
    if (!product) return;

    const special = specialPromoPrice(product);
    const quantity = Number(item.quantity || 0);
    if (item.type === "empanadas") {
      if (special === null && item.specialPromoPrice == null) return;
      item.total = special !== null
        ? special * quantity
        : (item.flavors || []).reduce((sum, flavor) =>
          sum + Number(flavor.quantity || 0) * applyPercentDiscount(flavor.unitPrice, product), 0);
      item.unitPrice = quantity > 0 ? item.total / quantity : 0;
    } else {
      const gift = optionalFriesPromo(product) && !itemWantsGift(item) ? null : giftPromoFixedPrice(product);
      if (special === null && gift === null && item.specialPromoPrice == null && item.giftFixedPrice == null) return;

      let base = Number(product.price || 0);
      let extras = 0;
      const sizeGroups = (special !== null || item.specialPromoPrice != null) && currentProductIsPizza(product)
        ? getProductGroups(product.id).filter(isSizeGroup)
        : [];
      for (const option of item.options || []) {
        const price = Number(option.price || 0);
        if (sizeGroups.some(group => String(group.id) === String(option.groupId))) base = price;
        else extras += price;
      }
      item.unitPrice = (special ?? gift ?? applyPercentDiscount(base, product)) + extras;
      item.total = item.unitPrice * quantity;
      item.giftFixedPrice = gift;
    }
    item.specialPromoPrice = special;
    item.promoPercent = percentPromoForProduct(product);
    changed = true;
  });
  if (changed) saveCart();
}

function cartGiftItems(){
  if(activePromoRuleType()!=="gift") return [];

  /*
    Si el regalo es el mismo producto/categoría de la promo,
    se descuenta dentro de la cantidad comprada (v74).
    Si es un producto diferente —por ejemplo 6 empanadas
    => 1 Coca Cola 500 ml— se agrega aparte como GRATIS.
  */
  if (promoUsesIncludedFreeUnits()) {
    return [];
  }
  const target=String(business?.promo_target_id??"");
  const trigger=Math.max(1,Number(business?.promo_trigger_qty||1));
  const rewardQty=Math.max(1,Number(business?.promo_reward_qty||1));
  const reward=productById(business?.promo_reward_product_id);
  if(!target || !reward) return [];

  let matched=0;
  cart.forEach(item=>{
    const p=productById(item.productId);
    if(!p) return;
    const ok=productMatchesPromo(p);
    if(ok && (!optionalFriesPromo(p) || itemWantsGift(item))) matched+=Number(item.quantity||0);
  });

  let times=Math.floor(matched/trigger);
  if(business?.promo_repeat===false) times=Math.min(1,times);
  const optionalKechuOffer = business?.slug === "carro-kechu-carmelo" &&
    business?.promo_fixed_price != null && /frita/.test(normalizeText(reward.name));
  // En Kechu las fritas ya están incluidas en la opción "Con fritas (promo)".
  // No generar otro artículo gratuito en carrito, pedido ni WhatsApp.
  if (optionalKechuOffer) return [];
  const qty=times*rewardQty;
  return qty>0 ? [{
    type:"promo_gift",productId:reward.id,productName:reward.name,
    quantity:qty,unitPrice:0,total:0,options:[],promoLabel:"REGALO PROMO"
  }] : [];
}

function promoGiftRule() {
  if (
    activePromoRuleType() !== "gift"
  ) {
    return null;
  }

  const triggerQty =
    Math.max(
      1,
      Number(
        business?.promo_trigger_qty ||
        1
      )
    );

  const rewardQty =
    Math.max(
      1,
      Number(
        business?.promo_reward_qty ||
        1
      )
    );

  const rewardProduct =
    productById(
      business?.promo_reward_product_id
    );

  if (!rewardProduct) {
    return null;
  }

  return {
    triggerQty,
    rewardQty,
    rewardProduct,
    repeat:
      business?.promo_repeat !== false
  };
}

function productMatchesGiftTarget(product) {
  if (!product) {
    return false;
  }

  const target =
    String(
      business?.promo_target_id ?? ""
    );

  if (business?.promo_target_type === "products") {
    return (business.promo_target_product_ids || []).map(String).includes(String(product.id));
  }

  if (!target) {
    return false;
  }
  return (
    business?.promo_target_type ===
    "product"
      ? String(product.id) === target
      : String(product.category_id) ===
        target
  );
}

function promoUsesIncludedFreeUnits() {
  const rule =
    promoGiftRule();

  if (!rule) {
    return false;
  }

  /*
    Si el producto que se regala también pertenece al producto/categoría
    que activa la promo, interpretamos la regla como:
    "de la cantidad elegida, X unidades son gratis".

    Ejemplo:
    categoría Empanadas / cada 10 / 2 Empanadas gratis
    El cliente elige 12 -> paga 10.
  */
  return productMatchesGiftTarget(
    rule.rewardProduct
  );
}

function totalGiftTargetQuantity() {
  let total = 0;

  cart.forEach((item) => {
    const product =
      productById(
        item.productId
      );

    if (
      productMatchesGiftTarget(
        product
      )
    ) {
      total +=
        Number(
          item.quantity || 0
        );
    }
  });

  return total;
}

function totalIncludedFreeQuantity() {
  const rule =
    promoGiftRule();

  if (
    !rule ||
    !promoUsesIncludedFreeUnits()
  ) {
    return 0;
  }

  const matchingQty =
    totalGiftTargetQuantity();

  let times =
    Math.floor(
      matchingQty /
      rule.triggerQty
    );

  if (!rule.repeat) {
    times =
      Math.min(
        1,
        times
      );
  }

  return (
    times *
    rule.rewardQty
  );
}

function includedGiftAllocation() {
  const allocation =
    new Map();

  let remainingFree =
    totalIncludedFreeQuantity();

  if (remainingFree <= 0) {
    return allocation;
  }

  const rewardProductId =
    String(
      business?.promo_reward_product_id ??
      ""
    );

  /*
    Descontamos las unidades gratis únicamente del producto configurado
    como regalo. Recorremos de atrás hacia adelante para mantener estable
    el cálculo si el mismo producto fue agregado más de una vez.
  */
  [...cart]
    .reverse()
    .forEach((item) => {
      if (remainingFree <= 0) {
        return;
      }

      if (
        String(item.productId) !==
        rewardProductId
      ) {
        return;
      }

      const qty =
        Number(
          item.quantity || 0
        );

      const freeQty =
        Math.min(
          qty,
          remainingFree
        );

      if (freeQty > 0) {
        allocation.set(
          item.key,
          freeQty
        );

        remainingFree -=
          freeQty;
      }
    });

  return allocation;
}

function includedFreeQtyForItem(item) {
  return Number(
    includedGiftAllocation().get(
      item.key
    ) || 0
  );
}

function itemEffectiveTotal(item) {
  const rawTotal =
    Number(
      item.total || 0
    );

  const freeQty =
    includedFreeQtyForItem(
      item
    );

  if (
    freeQty <= 0 ||
    Number(item.quantity || 0) <= 0
  ) {
    return rawTotal;
  }

  const unitValue =
    rawTotal /
    Number(item.quantity);

  return Math.max(
    0,
    rawTotal -
    unitValue * freeQty
  );
}

function itemPromoSavings(item) {
  return Math.max(
    0,
    Number(item.total || 0) -
    itemEffectiveTotal(item)
  );
}

function currentProductNewFreeUnits(
  candidateQuantity
) {
  const rule =
    promoGiftRule();

  if (
    !rule ||
    !promoUsesIncludedFreeUnits() ||
    !currentProduct ||
    String(currentProduct.id) !==
      String(rule.rewardProduct.id) ||
    !productMatchesGiftTarget(
      currentProduct
    )
  ) {
    return 0;
  }

  const existingQty =
    totalGiftTargetQuantity();

  const beforeTimes =
    Math.floor(
      existingQty /
      rule.triggerQty
    );

  const afterTimes =
    Math.floor(
      (
        existingQty +
        Number(
          candidateQuantity || 0
        )
      ) /
      rule.triggerQty
    );

  const safeBefore =
    rule.repeat
      ? beforeTimes
      : Math.min(1,beforeTimes);

  const safeAfter =
    rule.repeat
      ? afterTimes
      : Math.min(1,afterTimes);

  return Math.max(
    0,
    (
      safeAfter -
      safeBefore
    ) *
    rule.rewardQty
  );
}


function normalizedCategoryName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function kechuCategoryPhoto(categoryName) {
  if (document.documentElement.dataset.storeTheme !== "carro-kechu-carmelo") return "";
  const photos = {
    "hamburguesas": "assets/kechu/categorias/hamburguesas-real-v207.webp",
    "milanesas": "assets/kechu/categorias/milanesas-real-v207.webp",
    "chivitos": "assets/kechu/categorias/chivitos-real-v207.webp",
    "papas-fritas": "assets/kechu/categorias/papas-fritas-sin-fondo-v209.webp",
    "porciones": "assets/kechu/categorias/porciones-v199.webp",
    "postres": "assets/kechu/categorias/postres-sin-fondo-v209.webp",
    "bebidas": "assets/kechu/categorias/bebidas-sin-fondo-v209.webp"
  };
  const photo = photos[kechuCategoryKey(categoryName)];
  if (!photo) return "";
  return '<span class="category-tab-visual kechu-real-category-photo"><img src="' +
    photo + '" alt="" loading="lazy" decoding="async"></span>';
}

function categoryVisualMarkup(categoryName) {
  const realPhoto = kechuCategoryPhoto(categoryName);
  if (realPhoto) return realPhoto;
  const name =
    normalizedCategoryName(
      categoryName
    );

  let type = "generic";

  if (name.includes("pizza")) {
    type = "pizza";
  } else if (name.includes("empan")) {
    type = "empanada";
  } else if (
    name.includes("bebida") ||
    name.includes("refresco") ||
    name.includes("drink")
  ) {
    type = "drink";
  } else if (
    name.includes("postre") ||
    name.includes("dulce")
  ) {
    type = "dessert";
  } else if (
    name.includes("hamburg") ||
    name.includes("burger")
  ) {
    type = "burger";
  } else if (
    name.includes("papa") ||
    name.includes("frita")
  ) {
    type = "fries";
  } else if (
    name.includes("parrilla") ||
    name.includes("carne")
  ) {
    type = "grill";
  }

  const art = {
    pizza: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="pizzaCrust" x1="0" x2="1">
            <stop stop-color="#F8C45E"/>
            <stop offset="1" stop-color="#D98A24"/>
          </linearGradient>
          <linearGradient id="pizzaCheese" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#FFE37A"/>
            <stop offset="1" stop-color="#F4B633"/>
          </linearGradient>
        </defs>
        <path d="M12 48 28 12c1-3 5-4 8-2l17 12c3 2 3 7 0 9L12 48Z"
          fill="url(#pizzaCheese)" stroke="#C66A18" stroke-width="2"/>
        <path d="M27 12c4-5 11-6 17-2l10 7c5 3 6 9 3 14"
          fill="none" stroke="url(#pizzaCrust)" stroke-width="7" stroke-linecap="round"/>
        <circle cx="32" cy="27" r="4" fill="#D94A33"/>
        <circle cx="42" cy="31" r="4" fill="#D94A33"/>
        <circle cx="27" cy="38" r="3.7" fill="#D94A33"/>
        <path d="m37 20 3 3M22 31l3 2M37 39l3-2"
          stroke="#3C9B4A" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `,
    empanada: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="empFill" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#FFD66B"/>
            <stop offset=".55" stop-color="#EAA23A"/>
            <stop offset="1" stop-color="#C8731E"/>
          </linearGradient>
        </defs>
        <path d="M11 39c11-20 29-27 43-16-1 19-16 31-35 27-7-2-11-6-8-11Z"
          fill="url(#empFill)" stroke="#B76418" stroke-width="2.2"/>
        <path d="M15 40c7 4 21 5 35-11"
          fill="none" stroke="#FFE5A0" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M17 43c2 2 3 3 5 4m2-7c2 2 3 3 5 4m2-7c2 2 3 2 5 3m2-7c2 1 3 2 5 2"
          stroke="#9E5517" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `,
    drink: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="cola" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#6E351F"/>
            <stop offset=".55" stop-color="#3D1B12"/>
            <stop offset="1" stop-color="#170C0A"/>
          </linearGradient>
        </defs>
        <path d="M18 12h30l-4 40H22L18 12Z"
          fill="#F7F9FC" stroke="#B9C3D2" stroke-width="2"/>
        <path d="M21 24h24l-3 25H24L21 24Z" fill="url(#cola)"/>
        <path d="M38 8c6 5 8 11 8 19" fill="none"
          stroke="#E33E34" stroke-width="3" stroke-linecap="round"/>
        <rect x="25" y="18" width="8" height="7" rx="2" fill="#D9EEF5" opacity=".9"/>
        <rect x="35" y="20" width="7" height="6" rx="2" fill="#D9EEF5" opacity=".9"/>
        <path d="M22 29h22" stroke="#F4C565" stroke-width="1.5" opacity=".7"/>
      </svg>
    `,
    dessert: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="cake" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#FFF1C6"/>
            <stop offset="1" stop-color="#F0C981"/>
          </linearGradient>
        </defs>
        <path d="M12 49 25 18h24l5 31H12Z"
          fill="url(#cake)" stroke="#C9944E" stroke-width="2"/>
        <path d="M25 18c6-8 15-8 24 0"
          fill="#FFF" stroke="#E7D7C5" stroke-width="2"/>
        <path d="M20 29h31" stroke="#C98649" stroke-width="4"/>
        <path d="M25 19c6-5 11-5 16-1 3-4 7-4 11-1"
          fill="none" stroke="#D82842" stroke-width="6" stroke-linecap="round"/>
        <circle cx="34" cy="14" r="4" fill="#D82842"/>
        <circle cx="45" cy="15" r="4" fill="#C91E37"/>
      </svg>
    `,
    burger: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 28c1-11 9-17 20-17s19 6 20 17H12Z"
          fill="#E7A944" stroke="#B86C22" stroke-width="2"/>
        <path d="M14 32h36" stroke="#4D9F48" stroke-width="5" stroke-linecap="round"/>
        <path d="M16 39h32" stroke="#8E4026" stroke-width="8" stroke-linecap="round"/>
        <path d="M18 35h28" stroke="#F6C84B" stroke-width="4" stroke-linecap="round"/>
        <path d="M14 47c3 6 32 6 36 0H14Z" fill="#D89235" stroke="#A9611D" stroke-width="2"/>
        <circle cx="25" cy="20" r="1.3" fill="#FFF0B5"/>
        <circle cx="34" cy="18" r="1.3" fill="#FFF0B5"/>
        <circle cx="41" cy="22" r="1.3" fill="#FFF0B5"/>
      </svg>
    `,
    fries: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M18 14v24M27 10v28M36 12v25M45 8v30"
          stroke="#F3C648" stroke-width="6" stroke-linecap="round"/>
        <path d="M15 29h34l-4 25H20l-5-25Z"
          fill="#D73A32" stroke="#A8211D" stroke-width="2"/>
        <path d="M20 33h24" stroke="#F4C565" stroke-width="3"/>
      </svg>
    `,
    grill: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M18 18c7-7 22-8 30 1 7 8 2 24-11 29-12 4-26-2-27-13-1-7 3-13 8-17Z"
          fill="#A64B2B" stroke="#74301E" stroke-width="2"/>
        <path d="M20 24 42 42M17 31l17 14M28 18l20 17M36 17l13 10"
          stroke="#572616" stroke-width="3" stroke-linecap="round"/>
        <path d="M17 23c7-6 21-7 30 0" stroke="#D97A49" stroke-width="2" opacity=".7"/>
      </svg>
    `,
    generic: `
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="22" fill="#EEF4FF" stroke="#B9CCE8" stroke-width="2"/>
        <path d="M22 39c3-10 7-15 10-15s7 5 10 15"
          fill="none" stroke="#0B43A0" stroke-width="3" stroke-linecap="round"/>
        <path d="M21 42h22" stroke="#D8A52A" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `
  };

  return `
    <span class="category-tab-visual category-tab-visual-${type}">
      ${art[type]}
    </span>
  `;
}

function kechuCategoryKey(name) {
  const value = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (value.includes("hamburg")) return "hamburguesas";
  if (value.includes("milan")) return "milanesas";
  if (value.includes("chivit")) return "chivitos";
  if (value.includes("papa")) return "papas-fritas";
  if (value.includes("porcion")) return "porciones";
  if (value.includes("postre") || value.includes("dulce")) return "postres";
  if (value.includes("bebida") || value.includes("refresco")) return "bebidas";
  return "generic";
}

// Conserva las categorías abiertas cuando se actualiza el inventario.
const kechuExpandedCategories = new Set();

function kechuCategoryPrompt(name) {
  const key = kechuCategoryKey(name);
  if (key === "hamburguesas") return "Elegí la tuya";
  if (key === "milanesas") return "Elegí la que más te gusta";
  return "Tocá para ver las opciones";
}

function renderCatalog() {
  const stackedCategories = document.documentElement.dataset.storeTheme === "carro-kechu-carmelo";
  const visibleCategories = categories.filter(
    (category) =>
      products.some(
        (product) =>
          String(product.category_id) ===
          String(category.id)
      )
  );

  if (!visibleCategories.length) {
    categoryTabs.innerHTML = "";
    catalogContent.innerHTML =
      '<div class="empty-card">Todav\u00eda no hay productos disponibles.</div>';
    return;
  }

  categoryTabs.innerHTML = visibleCategories.map((category, index) => `
    <button
      type="button"
      class="category-tab category-${kechuCategoryKey(category.name)} ${index === 0 ? "active" : ""}"
      data-category-key="${kechuCategoryKey(category.name)}"
      data-category-id="${escapeHTML(category.id)}"
    >
      ${categoryVisualMarkup(category.name)}
      <span class="category-tab-label">
        ${escapeHTML(category.name)}
      </span>
    </button>
  `).join("");

  categoryTabs
    .querySelectorAll(".category-tab")
    .forEach((button) => {
      button.addEventListener("click", () => {
        categoryTabs
          .querySelectorAll(".category-tab")
          .forEach((item) => item.classList.remove("active"));

        button.classList.add("active");

        const target =
          document.getElementById(
            `category-${button.dataset.categoryId}`
          );

        target?.scrollIntoView({
          behavior:"smooth",
          block:"start"
        });
      });
    });

  catalogContent.innerHTML = visibleCategories.map((category) => {
    const categoryProducts = products.filter(
      (product) =>
        String(product.category_id) === String(category.id)
    );

    if (stackedCategories) {
      return `
        <details
          id="category-${escapeHTML(category.id)}"
          class="category-section kechu-category-stack"
          data-category-id="${escapeHTML(category.id)}"
          ${kechuExpandedCategories.has(String(category.id)) ? "open" : ""}
        >
          <summary class="kechu-category-summary category-${kechuCategoryKey(category.name)}">
            ${categoryVisualMarkup(category.name)}
            <span class="kechu-stack-heading">
              <strong>${escapeHTML(category.name)}</strong>
              <span>${escapeHTML(kechuCategoryPrompt(category.name))}</span>
              <small>${categoryProducts.length} ${categoryProducts.length === 1 ? "producto" : "productos"}</small>
            </span>
            <span class="kechu-stack-indicator" aria-hidden="true"></span>
          </summary>
          <div class="products-grid kechu-category-products">
            ${categoryProducts.map(renderProductCard).join("")}
          </div>
        </details>
      `;
    }

    return `
      <section
        id="category-${escapeHTML(category.id)}"
        class="category-section"
      >
        <div class="category-section-title">
          <h3>${escapeHTML(category.name)}</h3>
          <span>
            ${categoryProducts.length}
            ${categoryProducts.length === 1 ? "producto" : "productos"}
          </span>
        </div>

        <div class="products-grid">
          ${categoryProducts.map(renderProductCard).join("")}
        </div>
      </section>
    `;
  }).join("");


  catalogContent.querySelectorAll(".kechu-category-stack").forEach((section) => {
    section.addEventListener("toggle", () => {
      const id = String(section.dataset.categoryId);
      if (section.open) kechuExpandedCategories.add(id);
      else kechuExpandedCategories.delete(id);
    });
  });

  catalogContent
    .querySelectorAll(".product-card")
    .forEach((card) => {
      const openCardProduct = async () => {
        if (!(await requireOrderingOpen())) {
          return;
        }

        const product = products.find(
          (item) =>
            String(item.id) ===
            String(card.dataset.productId)
        );

        if (product) {
          if (product.available === false) {
            showToast("Este producto esta agotado por el momento.");
            return;
          }

          openProduct(product);
        }
      };

      card.addEventListener(
        "click",
        openCardProduct
      );

      card.addEventListener(
        "keydown",
        (event) => {
          if (
            event.key === "Enter" ||
            event.key === " "
          ) {
            event.preventDefault();
            openCardProduct();
          }
        }
      );
    });
}

function renderProductCard(product) {
  const kechuMobile = document.documentElement.dataset.storeTheme === "carro-kechu-carmelo" &&
    window.matchMedia("(max-width: 899px)").matches;
  const originalDescription = String(product.description || "");
  const readableDescription = kechuMobile && originalDescription === originalDescription.toLocaleUpperCase("es-UY")
    ? originalDescription.charAt(0).toLocaleUpperCase("es-UY") + originalDescription.slice(1).toLocaleLowerCase("es-UY")
    : originalDescription;
  const productGroups = getProductGroups(product.id);
  const hasOptions = productGroups.length > 0;

  const productCategory =
    categories.find(
      (category) =>
        String(category.id) ===
        String(product.category_id)
    );

  const pizzaProduct =
    normalizeText(
      productCategory?.name || ""
    ).includes("pizza");

  const promoPercent =
    percentPromoForProduct(product);

  const discountedFixedPrice =
    promoBasePrice(product.price,product);

  const priceText =
    optionalFriesPromo(product)
      ? `<span class="kechu-price-choice">Sin fritas ${money(product.price)}</span><span class="kechu-price-choice">Con fritas ${money(giftPromoFixedPrice(product))}</span>`
      : specialPromoPrice(product) !== null
        ? money(discountedFixedPrice)
      : pizzaProduct && hasOptions
      ? promoPercent > 0
        ? `<span class="promo-price-chip">-${promoPercent}% HOY</span> Elegí tamaño`
        : "Elegí tamaño"
      : Number(product.price || 0) > 0
        ? promoPercent > 0
          ? `<span class="promo-old-price">${money(product.price)}</span> <strong class="promo-new-price">${money(discountedFixedPrice)}</strong> <span class="promo-price-chip">-${promoPercent}%</span>`
          : money(discountedFixedPrice)
        : hasOptions
          ? promoPercent > 0
            ? `<span class="promo-price-chip">-${promoPercent}% HOY</span> Elegí opciones`
            : "Elegí opciones"
          : money(0);

  return `
    <div
      class="product-card ${product.available === false ? "product-sold-out" : ""}"
      role="button"
      tabindex="${product.available === false ? "-1" : "0"}"
      data-product-id="${escapeHTML(product.id)}"
      aria-label="Abrir ${escapeHTML(product.name)}"
    >
      <div class="product-image">
        ${
          product.image_url
            ? `
              <img
                src="${escapeHTML(product.image_url)}"
                alt="${escapeHTML(product.name)}"
                loading="lazy"
                decoding="async"
              >
            `
            : `
              <div class="product-image-placeholder">
                <span class="product-placeholder-mark">
                  ${escapeHTML(
                    kechuMobile ? "Foto pendiente" : String(product.name || "MM")
                      .trim()
                      .split(/\s+/)
                      .slice(0,2)
                      .map((word) => word[0])
                      .join("")
                      .toUpperCase()
                  )}
                </span>
              </div>
            `
        }

        ${
          product.available === false
            ? '<span class="sold-out-badge">AGOTADO</span>'
            : product.featured
              ? '<span class="featured-badge">DESTACADO</span>'
              : ""
        }
      </div>

      <div class="product-info">
        <h4 class="${String(product.name || "").length > 12 ? "product-name-long" : ""}">${escapeHTML(product.name)}</h4>

        ${
          product.description
            ? `
              <p class="product-description">
                ${escapeHTML(readableDescription)}
              </p>
            `
            : ""
        }

        <div class="product-price ${optionalFriesPromo(product) ? "kechu-fries-price" : ""}">
          ${priceText}
          ${
            Number(product.old_price || 0) > Number(product.price || 0)
              ? `<small><s>${money(product.old_price)}</s></small>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function getProductGroups(productId) {
  return groups
    .filter(
      (group) =>
        String(group.product_id) === String(productId)
    )
    .sort(sortByOrderThenId);
}


function currentProductIsPizza(product = currentProduct) {
  const category =
    categories.find(
      (item) =>
        String(item.id) ===
        String(product?.category_id)
    );

  return normalizeText(
    category?.name || ""
  ).includes("pizza");
}

function isSizeGroup(group) {
  const name =
    normalizeText(group?.name || "");

  if (
    name.includes("tamano") ||
    name.includes("medida") ||
    name.includes("size")
  ) {
    return true;
  }

  const groupOptions =
    options.filter(
      (option) =>
        String(option.group_id) ===
        String(group?.id)
    );

  return groupOptions.some((option) => {
    const optionName =
      normalizeText(
        option.name || ""
      );

    return (
      optionName.includes("individual") ||
      optionName.includes("1/2 metro") ||
      optionName.includes("medio metro") ||
      optionName.includes("1 metro")
    );
  });
}


function isPlainMuzzarellaOption(option) {
  const name =
    normalizeText(
      option?.name || ""
    );

  const mentionsMuzzarella =
    name.includes("muzzarella") ||
    name.includes("mozzarella");

  const saysSolo =
    name.includes("solo");

  return (
    mentionsMuzzarella &&
    saysSolo
  );
}

function syncExclusivePlainOption(group) {
  if (!group) {
    return;
  }

  const groupOptions =
    getGroupOptions(group.id);

  const plainOption =
    groupOptions.find(
      isPlainMuzzarellaOption
    );

  if (!plainOption) {
    return;
  }

  const groupElement =
    productModalContent.querySelector(
      `.option-group[data-group-id="${group.id}"]`
    );

  if (!groupElement) {
    return;
  }

  const plainRow =
    groupElement.querySelector(
      `.option-row[data-option-id="${plainOption.id}"]`
    );

  const plainInput =
    plainRow?.querySelector("input");

  const extraRows =
    Array.from(
      groupElement.querySelectorAll(
        ".option-row"
      )
    ).filter(
      (row) =>
        String(row.dataset.optionId) !==
        String(plainOption.id)
    );

  if (!plainInput) {
    return;
  }

  const selectedExtraRows =
    extraRows.filter(
      (row) =>
        row.querySelector("input")?.checked
    );

  if (plainInput.checked) {
    extraRows.forEach((row) => {
      const input =
        row.querySelector("input");

      if (input) {
        input.checked = false;
      }

      row.classList.add(
        "pizza-exclusive-hidden"
      );
    });

    plainRow?.classList.remove(
      "pizza-exclusive-hidden"
    );

    selectedOptions.set(
      String(group.id),
      [String(plainOption.id)]
    );

    return;
  }

  if (selectedExtraRows.length) {
    plainRow?.classList.add(
      "pizza-exclusive-hidden"
    );

    extraRows.forEach((row) => {
      row.classList.remove(
        "pizza-exclusive-hidden"
      );
    });

    return;
  }

  plainRow?.classList.remove(
    "pizza-exclusive-hidden"
  );

  extraRows.forEach((row) => {
    row.classList.remove(
      "pizza-exclusive-hidden"
    );
  });
}


function currentProductIsEmpanadas() {
  const category =
    categories.find(
      (item) =>
        String(item.id) ===
        String(currentProduct?.category_id)
    );

  const categoryName =
    normalizeText(
      category?.name || ""
    );

  const productName =
    normalizeText(
      currentProduct?.name || ""
    );

  return (
    categoryName.includes("empanada") ||
    productName.includes("empanada")
  );
}

function empanadaFlavorCount(optionId) {
  return Number(
    empanadaFlavorCounts.get(
      String(optionId)
    ) || 0
  );
}

function empanadaTotalQuantity() {
  let total = 0;

  empanadaFlavorCounts.forEach(
    (quantity) => {
      total += Number(quantity || 0);
    }
  );

  return total;
}

function empanadaTotalPrice() {
  const special = specialPromoPrice(currentProduct);
  if (special !== null) return special * empanadaTotalQuantity();

  let total = 0;

  empanadaFlavorCounts.forEach(
    (quantity, optionId) => {
      const option =
        options.find(
          (item) =>
            String(item.id) ===
            String(optionId)
        );

      if (!option) {
        return;
      }

      total +=
        Number(quantity || 0) *
        applyPercentDiscount(
          Number(option.price_delta || 0),
          currentProduct
        );
    }
  );

  return total;
}

function selectedEmpanadaFlavors() {
  const result = [];

  empanadaFlavorCounts.forEach(
    (quantity, optionId) => {
      const qty =
        Number(quantity || 0);

      if (qty <= 0) {
        return;
      }

      const option =
        options.find(
          (item) =>
            String(item.id) ===
            String(optionId)
        );

      if (!option) {
        return;
      }

      const group =
        groups.find(
          (item) =>
            String(item.id) ===
            String(option.group_id)
        );

      result.push({
        optionId:option.id,
        optionName:option.name,
        groupId:group?.id ?? option.group_id,
        groupName:group?.name || "Sabores",
        quantity:qty,
        unitPrice:Number(option.price_delta || 0),
        total:
          qty *
          Number(option.price_delta || 0)
      });
    }
  );

  return result;
}

function getGroupOptions(groupId) {
  return options
    .filter(
      (option) =>
        String(option.group_id) === String(groupId) &&
        !(optionalFriesPromo(currentProduct) && /^(con |papas )?fritas$/.test(normalizeText(option.name).trim()))
    )
    .sort(sortByOrderThenId);
}

function openProduct(product) {
  currentProduct = product;
  currentGiftChoice = null;
  currentQuantity = 1;
  selectedOptions = new Map();
  empanadaFlavorCounts = new Map();

  productModalContent.innerHTML = `
    ${
      product.image_url
        ? `
          <img
            class="product-modal-image"
            src="${escapeHTML(product.image_url)}"
            alt="${escapeHTML(product.name)}"
          >
        `
        : ""
    }

    <div class="product-modal-layout">

      <div class="product-modal-scroll">

        <div class="product-modal-body">

          <h2>${escapeHTML(product.name)}</h2>

          ${
            product.description
              ? `
                <p class="product-modal-description">
                  ${escapeHTML(product.description)}
                </p>
              `
              : ""
          }

          <div id="liveProductPrice" class="live-price">
            ${money(product.price)}
          </div>

          <div id="productFormError" class="form-error"></div>

          <div id="optionGroups" class="option-groups">
            ${renderGiftChoice(product)}
            ${renderOptionGroups(product)}
          </div>

        </div>

      </div>

      <div class="product-actions">

        <div class="quantity-control ${
          currentProductIsEmpanadas()
            ? "empanadas-main-quantity-hidden"
            : ""
        }">
          <button id="decreaseQuantity" type="button" aria-label="Quitar uno">-</button>
          <strong id="quantityValue">1</strong>
          <button id="increaseQuantity" type="button" aria-label="Agregar uno">+</button>
        </div>

        <button id="addToCartButton" class="primary-action" type="button">
          Agregar al pedido
        </button>

      </div>

    </div>
  `;

  productModalContent.querySelectorAll('input[name="giftChoice"]').forEach(input => {
    input.addEventListener("change", () => {
      currentGiftChoice = input.value;
      hideProductError();
      refreshPrice();
    });
  });
  bindProductFormEvents();

  productModal.classList.add("open");
  productModal.setAttribute("aria-hidden","false");
  document.body.classList.add("modal-open");

  refreshDependentOptions();

  getProductGroups(currentProduct.id)
    .forEach(
      syncExclusivePlainOption
    );

  refreshPrice();
}

function renderOptionGroups(product) {
  const productGroups = getProductGroups(product.id);

  if (!productGroups.length) {
    return "";
  }

  return productGroups.map((group) => {
    const groupOptions = getGroupOptions(group.id);

    return `
      <section
        class="option-group"
        data-group-id="${escapeHTML(group.id)}"
        data-required="${group.required ? "true" : "false"}"
        data-selection-type="${escapeHTML(group.selection_type)}"
        data-max-select="${escapeHTML(group.max_select ?? "")}"
      >
        <div class="option-group-header">
          <h3>${escapeHTML(group.name)}</h3>
          <span>
            ${
              currentProductIsEmpanadas()
                ? "ELEG&Iacute; CANTIDADES"
                : group.required
                  ? "OBLIGATORIO"
                  : "OPCIONAL"
            }
          </span>
        </div>

        <div class="option-list">
          ${groupOptions.map((option) => {
            if (currentProductIsEmpanadas()) {
              return `
                <div
                  class="option-row empanada-flavor-row"
                  data-option-id="${escapeHTML(option.id)}"
                >
                  <span class="option-copy">
                    <strong>${escapeHTML(option.name)}</strong>
                    <small>${percentPromoForProduct(currentProduct)>0 ? `<s>${money(option.price_delta)}</s> ${money(applyPercentDiscount(option.price_delta,currentProduct))}` : money(option.price_delta)} c/u</small>
                  </span>

                  <div
                    class="empanada-quantity-control"
                    data-empanada-option-id="${escapeHTML(option.id)}"
                  >
                    <button type="button" class="empanada-minus">-</button>
                    <strong class="empanada-flavor-count">0</strong>
                    <button type="button" class="empanada-plus">+</button>
                  </div>
                </div>
              `;
            }

            const inputType =
              group.selection_type === "single"
                ? "radio"
                : "checkbox";

            return `
              <label
                class="option-row"
                data-option-id="${escapeHTML(option.id)}"
                data-parent-option-id="${escapeHTML(option.depends_on_option_id ?? "")}"
              >
                <input
                  type="${inputType}"
                  name="group-${escapeHTML(group.id)}"
                  value="${escapeHTML(option.id)}"
                >

                <span class="option-copy">
                  <strong>${escapeHTML(option.name)}</strong>
                  <small>
                    ${
                      isSizeGroup(group)
                        ? (
                            percentPromoForProduct(product) > 0
                              ? `<s>${money(Number(option.price_delta || 0))}</s> ${money(applyPercentDiscount(Number(option.price_delta || 0),product))}`
                              : money(Number(option.price_delta || 0))
                          )
                        : Number(option.price_delta || 0) > 0
                          ? `+ ${money(option.price_delta)}`
                          : "Sin costo adicional"
                    }
                  </small>
                </span>
              </label>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }).join("");
}

function bindProductFormEvents() {
  if (currentProductIsEmpanadas()) {
    productModalContent
      .querySelectorAll(".empanada-quantity-control")
      .forEach((control) => {
        const optionId =
          String(control.dataset.empanadaOptionId);

        const countElement =
          control.querySelector(".empanada-flavor-count");

        const syncCount = () => {
          const count =
            empanadaFlavorCount(optionId);

          if (countElement) {
            countElement.textContent =
              String(count);
          }

          control
            .closest(".empanada-flavor-row")
            ?.classList.toggle(
              "has-quantity",
              count > 0
            );

          refreshPrice();
          hideProductError();
        };

        control
          .querySelector(".empanada-minus")
          ?.addEventListener("click", () => {
            empanadaFlavorCounts.set(
              optionId,
              Math.max(
                0,
                empanadaFlavorCount(optionId) - 1
              )
            );

            syncCount();
          });

        control
          .querySelector(".empanada-plus")
          ?.addEventListener("click", () => {
            empanadaFlavorCounts.set(
              optionId,
              empanadaFlavorCount(optionId) + 1
            );

            syncCount();
          });
      });
  }

  const optionInputs =
    productModalContent.querySelectorAll(
      '.option-row input'
    );

  optionInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const groupElement =
        input.closest(".option-group");

      const groupId =
        groupElement.dataset.groupId;

      const group = groups.find(
        (item) =>
          String(item.id) === String(groupId)
      );

      if (!group) {
        return;
      }

      const plainOption =
        getGroupOptions(group.id)
          .find(isPlainMuzzarellaOption);

      if (plainOption) {
        const currentOption =
          options.find(
            (option) =>
              String(option.id) ===
              String(input.value)
          );

        const plainInput =
          groupElement.querySelector(
            `input[value="${plainOption.id}"]`
          );

        if (
          input.checked &&
          isPlainMuzzarellaOption(
            currentOption
          )
        ) {
          groupElement
            .querySelectorAll("input")
            .forEach((otherInput) => {
              if (otherInput !== input) {
                otherInput.checked = false;
              }
            });
        } else if (
          input.checked &&
          plainInput
        ) {
          plainInput.checked = false;
        }
      }

      if (group.selection_type === "single") {
        selectedOptions.set(
          String(group.id),
          input.checked
            ? [String(input.value)]
            : []
        );
      } else {
        const checked =
          Array.from(
            groupElement.querySelectorAll(
              'input:checked'
            )
          ).map((item) => String(item.value));

        const maxSelect =
          Number(group.max_select || 0);

        if (
          maxSelect > 0 &&
          checked.length > maxSelect
        ) {
          input.checked = false;

          showToast(
            `Pod\u00e9s elegir hasta ${maxSelect} opciones en ${group.name}.`
          );

          return;
        }

        selectedOptions.set(
          String(group.id),
          Array.from(
            groupElement.querySelectorAll(
              'input:checked'
            )
          ).map((item) => String(item.value))
        );
      }

      syncExclusivePlainOption(group);
      clearInvalidSelections();
      refreshDependentOptions();
      syncExclusivePlainOption(group);
      refreshPrice();
      hideProductError();
    });
  });

  document
    .getElementById("decreaseQuantity")
    ?.addEventListener("click", () => {
      currentQuantity =
        Math.max(1,currentQuantity - 1);

      document.getElementById("quantityValue").textContent =
        currentQuantity;

      refreshPrice();
    });

  document
    .getElementById("increaseQuantity")
    ?.addEventListener("click", () => {
      currentQuantity += 1;

      document.getElementById("quantityValue").textContent =
        currentQuantity;

      refreshPrice();
    });

  document
    .getElementById("addToCartButton")
    ?.addEventListener(
      "click",
      addCurrentProductToCart
    );
}

function getSelectedOptionIds() {
  const result = new Set();

  selectedOptions.forEach((ids) => {
    ids.forEach((id) => result.add(String(id)));
  });

  return result;
}

function optionIsVisible(option, selectedIds) {
  if (!option.depends_on_option_id) {
    return true;
  }

  return selectedIds.has(
    String(option.depends_on_option_id)
  );
}

function refreshDependentOptions() {
  const selectedIds = getSelectedOptionIds();

  getProductGroups(currentProduct.id)
    .forEach((group) => {
      const groupElement =
        productModalContent.querySelector(
          `.option-group[data-group-id="${group.id}"]`
        );

      if (!groupElement) {
        return;
      }

      let visibleCount = 0;

      getGroupOptions(group.id)
        .forEach((option) => {
          const row =
            groupElement.querySelector(
              `.option-row[data-option-id="${option.id}"]`
            );

          if (!row) {
            return;
          }

          const visible =
            optionIsVisible(option,selectedIds);

          row.style.display =
            visible ? "flex" : "none";

          if (visible) {
            visibleCount += 1;
          }
        });

      groupElement.classList.toggle(
        "hidden",
        visibleCount === 0
      );
    });
}

function clearInvalidSelections() {
  const selectedIds = getSelectedOptionIds();

  getProductGroups(currentProduct.id)
    .forEach((group) => {
      const visibleIds = new Set(
        getGroupOptions(group.id)
          .filter(
            (option) =>
              optionIsVisible(option,selectedIds)
          )
          .map((option) => String(option.id))
      );

      const current =
        selectedOptions.get(String(group.id)) || [];

      const filtered =
        current.filter((id) => visibleIds.has(String(id)));

      if (filtered.length !== current.length) {
        selectedOptions.set(
          String(group.id),
          filtered
        );

        const groupElement =
          productModalContent.querySelector(
            `.option-group[data-group-id="${group.id}"]`
          );

        groupElement
          ?.querySelectorAll("input")
          .forEach((input) => {
            if (!visibleIds.has(String(input.value))) {
              input.checked = false;
            }
          });
      }
    });
}

function currentUnitPrice() {
  if (currentProductIsEmpanadas()) {
    return empanadaTotalPrice();
  }

  const pizzaProduct=currentProductIsPizza();
  const selectedIds=getSelectedOptionIds();
  let basePrice=pizzaProduct ? 0 : Number(currentProduct?.price||0);
  let extrasTotal=0;

  getProductGroups(currentProduct.id).forEach(group=>{
    getGroupOptions(group.id).forEach(option=>{
      if(!selectedIds.has(String(option.id))) return;
      const price=Number(option.price_delta||0);
      if(pizzaProduct && isSizeGroup(group)) basePrice=price;
      else extrasTotal+=price;
    });
  });

  return promoBasePrice(basePrice,currentProduct)+extrasTotal;
}

function refreshPrice() {
  const target =
    document.getElementById("liveProductPrice");

  const button =
    document.getElementById("addToCartButton");

  if (!target || !button) {
    return;
  }

  if (currentProductIsEmpanadas()) {
    const quantity =
      empanadaTotalQuantity();

    const rawTotal =
      empanadaTotalPrice();

    const freeQty =
      currentProductNewFreeUnits(
        quantity
      );

    const unitValue =
      quantity > 0
        ? rawTotal / quantity
        : 0;

    const total =
      Math.max(
        0,
        rawTotal -
        unitValue * freeQty
      );

    target.textContent =
      quantity > 0
        ? freeQty > 0
          ? `${quantity} empanadas · ${freeQty} GRATIS · Pagás ${money(total)}`
          : `${quantity} empanada${quantity === 1 ? "" : "s"} - ${money(total)}`
        : "Elegi los sabores y cantidades";

    button.textContent =
      quantity > 0
        ? freeQty > 0
          ? `Agregar ${quantity} · ${freeQty} GRATIS · ${money(total)}`
          : `Agregar ${quantity} empanada${quantity === 1 ? "" : "s"} - ${money(total)}`
        : "Elegi al menos 1 empanada";

    button.disabled =
      quantity === 0;

    return;
  }

  button.disabled = false;

  const unitPrice =
    currentUnitPrice();

  const total =
    unitPrice * currentQuantity;

  target.textContent =
    `Total: ${money(total)}`;

  button.textContent =
    `Agregar - ${money(total)}`;
}

function visibleOptionsForGroup(group) {
  const selectedIds = getSelectedOptionIds();

  return getGroupOptions(group.id)
    .filter(
      (option) =>
        optionIsVisible(option,selectedIds)
    );
}

function validateProductSelection() {
  if (optionalFriesPromo(currentProduct) && !["with", "without"].includes(currentGiftChoice)) {
    return "Elegí si querés la hamburguesa con fritas o sin fritas.";
  }
  if (currentProductIsEmpanadas()) {
    return (
      empanadaTotalQuantity() > 0
        ? ""
        : "Elegi al menos una empanada."
    );
  }

  const productGroups =
    getProductGroups(currentProduct.id);

  const pizzaProduct =
    currentProductIsPizza();

  for (const group of productGroups) {
    const visibleOptions =
      visibleOptionsForGroup(group);

    if (!visibleOptions.length) {
      continue;
    }

    const chosen =
      selectedOptions.get(
        String(group.id)
      ) || [];

    if (
      chosen.length > 1 &&
      getGroupOptions(group.id)
        .some(isPlainMuzzarellaOption)
    ) {
      const chosenOptions =
        chosen
          .map(
            (id) =>
              options.find(
                (option) =>
                  String(option.id) ===
                  String(id)
              )
          )
          .filter(Boolean);

      if (
        chosenOptions.some(
          isPlainMuzzarellaOption
        )
      ) {
        return "Elegi Solo Muzzarella o los extras, no ambas cosas.";
      }
    }

    const requiredForThisProduct =
      pizzaProduct
        ? isSizeGroup(group)
        : Boolean(group.required);

    if (
      requiredForThisProduct &&
      chosen.length === 0
    ) {
      return pizzaProduct
        ? "Eleg\u00ed el tama\u00f1o de la pizza."
        : `Eleg\u00ed una opci\u00f3n en ${group.name}.`;
    }

    const maxSelect =
      Number(group.max_select || 0);

    if (
      maxSelect > 0 &&
      chosen.length > maxSelect
    ) {
      return `Pod\u00e9s elegir hasta ${maxSelect} opciones en ${group.name}.`;
    }
  }

  return "";
}

async function addCurrentProductToCart() {
  if (!(await requireOrderingOpen())) {
    return;
  }
  if (!currentProduct) return;

  const error =
    validateProductSelection();

  if (error) {
    showProductError(error);
    return;
  }

  if (currentProductIsEmpanadas()) {
    const flavors =
      selectedEmpanadaFlavors();

    const quantity =
      empanadaTotalQuantity();

    const total =
      empanadaTotalPrice();

    cart.push({
      key:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      type:"empanadas",
      productId:currentProduct.id,
      productName:currentProduct.name,
      quantity,
      unitPrice:
        quantity > 0
          ? total / quantity
          : 0,
      total,
      promoPercent:percentPromoForProduct(currentProduct),
      specialPromoPrice:specialPromoPrice(currentProduct),
      flavors,
      options:flavors.map(
        (flavor) => ({
          groupId:flavor.groupId,
          groupName:flavor.groupName,
          optionId:flavor.optionId,
          optionName:
            `${flavor.quantity} ${flavor.optionName}`,
          price:flavor.unitPrice
        })
      )
    });

    saveCart();
    updateCartBar();
    closeProductModal();

    showToast(
      `${quantity} empanada${quantity === 1 ? "" : "s"} agregada${quantity === 1 ? "" : "s"} al pedido.`
    );

    return;
  }

  const selected = [];

  getProductGroups(currentProduct.id)
    .forEach((group) => {
      const ids =
        selectedOptions.get(String(group.id)) || [];

      ids.forEach((id) => {
        const option = options.find(
          (item) =>
            String(item.id) === String(id)
        );

        if (option) {
          const rawOptionPrice =
            Number(
              option.price_delta || 0
            );

          const optionContribution =
            rawOptionPrice;

          selected.push({
            groupId:group.id,
            groupName:group.name,
            optionId:option.id,
            optionName:option.name,
            price:optionContribution
          });
        }
      });
    });

  const giftChoice = optionalFriesPromo(currentProduct) ? currentGiftChoice : null;
  if (giftChoice) selected.push({
    groupId:"__gift_choice", optionId:"__gift_choice", groupName:"Acompañamiento",
    optionName:giftChoice === "with" ? "Con fritas (promo)" : "Sin fritas",
    price:0
  });
  const unitPrice =
    currentUnitPrice();
  const addedProductName = currentProduct.name;

  cart.push({
    key:`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
    productId:currentProduct.id,
    productName:currentProduct.name,
    quantity:currentQuantity,
    unitPrice,
    total:unitPrice * currentQuantity,
    promoPercent:percentPromoForProduct(currentProduct),
    giftChoice,
    specialPromoPrice:specialPromoPrice(currentProduct),
    giftFixedPrice:giftChoice === "without" ? null : giftPromoFixedPrice(currentProduct),
    options:selected
  });

  saveCart();
  updateCartBar();
  closeProductModal();

  showToast(
    `${addedProductName} agregado al pedido.`
  );
}

function showProductError(message) {
  const element =
    document.getElementById("productFormError");

  if (!element) {
    return;
  }

  element.textContent = message;
  element.classList.add("show");
}

function hideProductError() {
  document
    .getElementById("productFormError")
    ?.classList.remove("show");
}

function closeProductModal() {
  productModal.classList.remove("open");
  productModal.setAttribute("aria-hidden","true");
  document.body.classList.remove("modal-open");

  currentProduct = null;
  selectedOptions = new Map();
  empanadaFlavorCounts = new Map();
}

function openCartModal() {
  renderCart();

  cartModal.classList.add("open");
  cartModal.setAttribute("aria-hidden","false");
  document.body.classList.add("modal-open");
}

function closeCartModal() {
  cartModal.classList.remove("open");
  cartModal.setAttribute("aria-hidden","true");
  document.body.classList.remove("modal-open");
}

function renderCart() {
  if (!cart.length) {
    cartItems.innerHTML =
      '<div class="empty-card">Tu pedido todav\u00eda est\u00e1 vac\u00edo.</div>';

    cartModalTotal.textContent = "$0";
    return;
  }

  cartItems.innerHTML =
    cart.map((item) => {
      if (
        item.type === "empanadas" &&
        Array.isArray(item.flavors)
      ) {
        return `
          <article class="cart-item empanadas-cart-item">

            <div class="cart-item-top">
              <div>
                <h3>
                  ${item.quantity} EMPANADA${item.quantity === 1 ? "" : "S"}
                </h3>

                <p class="cart-item-options empanadas-cart-breakdown">
                  ${item.flavors.map(
                    (flavor) =>
                      `<strong>${escapeHTML(flavor.quantity)}</strong> ${escapeHTML(flavor.optionName)}`
                  ).join("<br>")}
                </p>
              </div>

              <strong>
                ${
                  includedFreeQtyForItem(item) > 0
                    ? money(itemEffectiveTotal(item))
                    : money(item.total)
                }
              </strong>
            </div>

            ${
              includedFreeQtyForItem(item) > 0
                ? `
                  <div class="included-promo-summary">
                    🎁 ${includedFreeQtyForItem(item)} EMPANADA${includedFreeQtyForItem(item) === 1 ? "" : "S"} GRATIS
                    <small>
                      Ahorrás ${money(itemPromoSavings(item))}
                    </small>
                  </div>
                `
                : ""
            }

            <div class="cart-item-bottom">
              <span>
                ${item.flavors.length}
                sabor${item.flavors.length === 1 ? "" : "es"}
              </span>

              <button
                type="button"
                class="cart-remove"
                data-cart-key="${escapeHTML(item.key)}"
              >
                Eliminar
              </button>
            </div>

          </article>
        `;
      }

      return `
        <article class="cart-item">

          <div class="cart-item-top">
            <div>
              <h3>
                ${item.quantity} x ${escapeHTML(item.productName)}
              </h3>

              ${
                item.options.length
                  ? `
                    <p class="cart-item-options">
                      ${item.options.map(
                        (option) =>
                          `${escapeHTML(option.groupName)}: ${escapeHTML(option.optionName)}`
                      ).join("<br>")}
                    </p>
                  `
                  : ""
              }
              ${
                Number(item.promoPercent || 0) > 0
                  ? `<p class="cart-promo-applied">PROMO -${Number(item.promoPercent)}% APLICADA</p>`
                  : ""
              }
            </div>

            <strong>
              ${money(itemEffectiveTotal(item))}
            </strong>
          </div>

          ${
            includedFreeQtyForItem(item) > 0
              ? `
                <div class="included-promo-summary">
                  🎁 ${includedFreeQtyForItem(item)} UNIDAD${includedFreeQtyForItem(item) === 1 ? "" : "ES"} GRATIS
                  <small>
                    Ahorrás ${money(itemPromoSavings(item))}
                  </small>
                </div>
              `
              : ""
          }

          <div class="cart-item-bottom">
            <span>${money(item.unitPrice)} c/u</span>

            <button
              type="button"
              class="cart-remove"
              data-cart-key="${escapeHTML(item.key)}"
            >
              Eliminar
            </button>
          </div>

        </article>
      `;
    }).join("");

  const giftItems = cartGiftItems();

  if (giftItems.length) {
    cartItems.innerHTML += giftItems.map(gift => `
      <article class="cart-item promo-gift-cart-item">
        <div class="cart-item-top">
          <div>
            <h3>${gift.quantity} x ${escapeHTML(gift.productName)}</h3>
            <p class="cart-item-options">🎁 REGALO PROMO</p>
          </div>
          <strong>GRATIS</strong>
        </div>
      </article>
    `).join("");
  }

  cartItems
    .querySelectorAll(".cart-remove")
    .forEach((button) => {
      button.addEventListener("click", () => {
        cart = cart.filter(
          (item) =>
            item.key !== button.dataset.cartKey
        );

        saveCart();
        updateCartBar();
        renderCart();
      });
    });

  cartModalTotal.textContent =
    money(cartGrandTotal());
}

function cartGrandTotal() {
  return cart.reduce(
    (sum,item) =>
      sum +
      itemEffectiveTotal(item),
    0
  );
}

function updateCartBar() {
  const quantity =
    cart.reduce(
      (sum,item) =>
        sum + Number(item.quantity || 0),
      0
    );

  cartCount.textContent =
    String(quantity);

  cartTotal.textContent =
    money(cartGrandTotal());

  cartModalTotal.textContent =
    money(cartGrandTotal());

  if (cartButton) {
    cartButton.classList.toggle("has-items", quantity > 0);
    cartButton.setAttribute("aria-hidden", quantity > 0 ? "false" : "true");
  }
}

function saveCart() {
  try {
    localStorage.setItem(
      `denexa-v104-cart-${business?.slug || TARGET_BUSINESS_SLUG}`,
      JSON.stringify(cart)
    );
  } catch (error) {
    console.warn("No se pudo guardar el carrito:", error);
  }
}

function restoreCart() {
  try {
    const stored =
      localStorage.getItem(
        `denexa-v104-cart-${business?.slug || TARGET_BUSINESS_SLUG}`
      );

    cart =
      stored
        ? JSON.parse(stored)
        : [];

    if (!Array.isArray(cart)) {
      cart = [];
    }

  } catch (error) {
    cart = [];
  }

  repriceFixedPromoCart();
  updateCartBar();
}


function openCheckoutModal() {
  checkoutFormError.classList.remove("show");
  checkoutFormError.textContent = "";

  checkoutItemsCount.textContent =
    cart.reduce(
      (sum,item) =>
        sum + Number(item.quantity || 0),
      0
    );

  checkoutTotal.textContent =
    money(cartGrandTotal());

  syncDeliveryFields();
  syncPaymentFields();

  checkoutModal.classList.add("open");
  checkoutModal.setAttribute("aria-hidden","false");
  document.body.classList.add("modal-open");

  // Do not open the keyboard or jump halfway down the form in Instagram.
  checkoutModal.querySelector(".modal-card").scrollTop = 0;
}

function closeCheckoutModal() {
  checkoutModal.classList.remove("open");
  checkoutModal.setAttribute("aria-hidden","true");
  document.body.classList.remove("modal-open");
}

function fulfillmentSettings() {
  const deliveryEnabled =
    business?.delivery_enabled !== false;

  const pickupEnabled =
    business?.pickup_enabled !== false;

  const pickupAddress =
    String(
      business?.pickup_address ||
      business?.address ||
      ""
    ).trim();

  return {
    deliveryEnabled,
    pickupEnabled,
    pickupAddress
  };
}

function setDefaultFulfillmentType() {
  const settings =
    fulfillmentSettings();

  if (settings.deliveryEnabled) {
    deliveryType.value = "delivery";
  } else if (settings.pickupEnabled) {
    deliveryType.value = "pickup";
  }
}

function configureFulfillmentOptions() {
  if (!deliveryType) {
    return;
  }

  const settings =
    fulfillmentSettings();

  const options = [];

  if (settings.deliveryEnabled) {
    options.push(
      '<option value="delivery">Delivery - env&iacute;o a domicilio</option>'
    );
  }

  if (settings.pickupEnabled) {
    options.push(
      '<option value="pickup">Retiro en el local</option>'
    );
  }

  /*
    La RPC no permite guardar ambos métodos desactivados,
    pero este fallback evita dejar el checkout inutilizable si
    todavía hay datos antiguos en caché.
  */
  if (!options.length) {
    options.push(
      '<option value="delivery">Delivery - env&iacute;o a domicilio</option>'
    );
  }

  const previous =
    deliveryType.value;

  deliveryType.innerHTML =
    options.join("");

  if (
    previous &&
    [...deliveryType.options].some(
      (option) =>
        option.value === previous
    )
  ) {
    deliveryType.value = previous;
  } else {
    setDefaultFulfillmentType();
  }

  if (deliveryChoiceField) {
    deliveryChoiceField.hidden =
      options.length === 1;
  }

  if (fulfillmentModeNotice) {
    if (
      settings.deliveryEnabled &&
      !settings.pickupEnabled
    ) {
      fulfillmentModeNotice.textContent =
        "Este comercio realiza únicamente entregas por delivery.";
      fulfillmentModeNotice.hidden = false;
    } else if (
      !settings.deliveryEnabled &&
      settings.pickupEnabled
    ) {
      fulfillmentModeNotice.textContent =
        "Este comercio trabaja únicamente con retiro en el local.";
      fulfillmentModeNotice.hidden = false;
    } else {
      fulfillmentModeNotice.hidden = true;
      fulfillmentModeNotice.textContent = "";
    }
  }

  syncDeliveryFields();
}

function syncFulfillmentButtons() {
  const settings = fulfillmentSettings();
  if (deliveryModeButton) {
    deliveryModeButton.hidden = !settings.deliveryEnabled;
    deliveryModeButton.classList.toggle("active", deliveryType.value === "delivery");
    deliveryModeButton.setAttribute("aria-pressed", deliveryType.value === "delivery" ? "true" : "false");
  }
  if (pickupModeButton) {
    pickupModeButton.hidden = !settings.pickupEnabled;
    pickupModeButton.classList.toggle("active", deliveryType.value === "pickup");
    pickupModeButton.setAttribute("aria-pressed", deliveryType.value === "pickup" ? "true" : "false");
  }
}

function isKechuPaymentMenu() {
  return String(business?.slug || "").toLowerCase() === "carro-kechu-carmelo";
}

function paymentAppliesToOrder() {
  return deliveryType.value === "delivery" || isKechuPaymentMenu();
}

function syncDeliveryFields() {
  const isDelivery =
    deliveryType.value === "delivery";

  const isPickup =
    deliveryType.value === "pickup";

  syncFulfillmentButtons();

  if (pickupInfoCard) {
    pickupInfoCard.hidden =
      !isPickup;
  }

  if (
    isPickup &&
    pickupAddressText
  ) {
    const settings =
      fulfillmentSettings();

    pickupAddressText.textContent =
      settings.pickupAddress ||
      "Consultá al comercio por la dirección de retiro.";
  }

  deliveryExtraFields.style.display =
    isDelivery ? "grid" : "none";

  customerAddress.required = isDelivery;
  paymentMethod.required = paymentAppliesToOrder();
  if (paymentFields) paymentFields.hidden = !paymentAppliesToOrder();

  if (!isDelivery) {
    customerAddress.value = "";
    customerReference.value = "";
    if (!paymentAppliesToOrder()) cashAmount.value = "";
  }

  syncPaymentFields();
}

function paymentDisplayDefaults() {
  return {
    bank:"A confirmar con el comercio",
    holder:"A confirmar con el comercio",
    account:"Solicitá los datos al comercio",
    currency:"Pesos uruguayos",
    instructions:
      "Realizá la transferencia por el total del pedido. Conservá el comprobante."
  };
}

function renderTransferInfo() {
  const defaults =
    paymentDisplayDefaults();

  if (!transferInfoCard) {
    return;
  }

  transferBankName.textContent =
    business?.payment_bank_name ||
    defaults.bank;

  transferAccountHolder.textContent =
    business?.payment_account_holder ||
    defaults.holder;

  transferAccountNumber.textContent =
    business?.payment_account_number ||
    defaults.account;

  transferCurrency.textContent =
    business?.payment_currency ||
    defaults.currency;

  const hasAccount = Boolean(
    business?.payment_bank_name?.trim() &&
    business?.payment_account_holder?.trim() &&
    business?.payment_account_number?.trim() &&
    !/^0+$/.test(business.payment_account_number.trim())
  );
  const transferGrid = transferInfoCard.querySelector(".transfer-info-grid");
  if (transferGrid) {
    transferGrid.hidden = !hasAccount;
    transferGrid.style.display = hasAccount ? "" : "none";
  }
  const transferHelp = transferInfoCard.querySelector(".transfer-info-head small");
  if (transferHelp) transferHelp.textContent = hasAccount
    ? "Usá estos datos para realizar el pago."
    : "El comercio te confirmará los datos de la cuenta.";
  transferInstructions.textContent = hasAccount
    ? business?.payment_instructions || defaults.instructions
    : "Elegiste transferencia. Solicitá al comercio los datos de la cuenta antes de pagar.";
}

function syncPaymentFields() {
  const applies = paymentAppliesToOrder();
  const isCash = paymentMethod.value === "cash";
  const isTransfer = paymentMethod.value === "transfer";
  paymentMethod.required = applies;
  if (paymentFields) paymentFields.hidden = !applies;
  const transferOption = paymentMethod.querySelector('option[value="transfer"]');
  if (transferOption) transferOption.textContent = isKechuPaymentMenu() ? "Transferencia" : "Transferencia / Débito";
  const askCashAmount = applies && isCash && !isKechuPaymentMenu();
  cashAmountField.hidden = !askCashAmount;
  cashAmountField.style.display = askCashAmount ? "grid" : "none";
  cashAmount.disabled = !askCashAmount;
  cashAmount.required = false;
  cashAmount.min = askCashAmount ? String(cartGrandTotal()) : "0";
  if (transferInfoCard) transferInfoCard.hidden = !(applies && isTransfer);
  if (!askCashAmount) cashAmount.value = "";
  if (applies && isTransfer) renderTransferInfo();
}

function showCheckoutError(message) {
  checkoutFormError.textContent = message;
  checkoutFormError.classList.add("show");
  checkoutFormError.scrollIntoView({ block: "nearest", behavior: "auto" });
}

// Android WebViews can hide native validation bubbles. Show the reason in-page.
checkoutForm.addEventListener("invalid", (event) => {
  event.preventDefault();
  const field = event.target;
  const first = checkoutForm.querySelector(":invalid");
  if (field !== first) return;
  const messages = {
    customerName: "Escribí tu nombre.",
    customerPhone: "Escribí tu celular.",
    customerAddress: "Escribí la dirección de entrega.",
    cashAmount: field.validity.valueMissing
      ? "Indicá con cuánto pagás. Si pagás justo, tocá «Pago justo»."
      : "El monto en efectivo debe ser igual o mayor al total."
  };
  showCheckoutError(messages[field.id] || "Revisá los datos del pedido.");
  field.focus({ preventScroll: true });
}, true);

document.getElementById("cashExactButton")?.addEventListener("click", () => {
  cashAmount.value = String(cartGrandTotal());
  hideCheckoutError();
});

function hideCheckoutError() {
  checkoutFormError.classList.remove("show");
}

async function saveOrderToSupabase() {
  const total = cartGrandTotal();

  const order = await insertRow(
    "orders",
    {
      business_id:business.id,
      customer_name:customerName.value.trim(),
      customer_phone:customerPhone.value.trim(),
      delivery_type:deliveryType.value,
      delivery_address:
        deliveryType.value === "delivery"
          ? customerAddress.value.trim()
          : null,
      delivery_reference:
        deliveryType.value === "delivery"
          ? customerReference.value.trim() || null
          : null,
      payment_method: paymentAppliesToOrder() ? paymentMethod.value : null,
      cash_amount:
        !isKechuPaymentMenu() &&
        paymentAppliesToOrder() &&
        paymentMethod.value === "cash" &&
        cashAmount.value
          ? Number(cashAmount.value)
          : null,
      notes:
        customerNotes.value.trim() || null,
      status:"received",
      total,
      source:"web"
    }
  );

  if (!order?.id) {
    throw new Error(
      "Supabase no devolvio el ID del pedido."
    );
  }

  for (const item of cart) {
    const orderItem = await insertRow(
      "order_items",
      {
        order_id:order.id,
        product_id:item.productId,
        product_name:item.productName,
        quantity:item.quantity,
        unit_price:
          Number(item.quantity || 0) > 0
            ? itemEffectiveTotal(item) /
              Number(item.quantity)
            : 0,
        total:
          itemEffectiveTotal(item)
      }
    );

    if (!orderItem?.id) {
      continue;
    }

    const freeQty =
      includedFreeQtyForItem(
        item
      );

    if (freeQty > 0) {
      await insertRow(
        "order_item_options",
        {
          order_item_id:orderItem.id,
          group_name:"PROMO",
          option_name:
            `${freeQty} UNIDAD${freeQty === 1 ? "" : "ES"} GRATIS`,
          price_delta:
            -itemPromoSavings(item)
        },
        false
      );
    }

    for (const option of item.options) {
      await insertRow(
        "order_item_options",
        {
          order_item_id:orderItem.id,
          group_name:option.groupName,
          option_name:option.optionName,
          price_delta:option.price
        },
        false
      );
    }
  }

  for (const gift of cartGiftItems()) {
    const giftOrderItem=await insertRow(
      "order_items",
      {
        order_id:order.id,
        product_id:gift.productId,
        product_name:gift.productName,
        quantity:gift.quantity,
        unit_price:0,
        total:0
      }
    );

    if(giftOrderItem?.id){
      await insertRow(
        "order_item_options",
        {
          order_item_id:giftOrderItem.id,
          group_name:"PROMO",
          option_name:"REGALO",
          price_delta:0
        },
        false
      );
    }
  }

  return order;
}


const WHATSAPP_ORDER_PHONE = "59892569559";

function whatsappOrderMessage() {
  const lines = [
    "\ud83c\udf54 *CARRO KECHU - NUEVO PEDIDO*",
    "",
    "\ud83e\uddfe *PEDIDO*",
    ""
  ];

  cart.forEach((item) => {
    if (
      item.type === "empanadas" &&
      Array.isArray(item.flavors)
    ) {
      const quantity =
        Number(item.quantity || 0);

      lines.push(
        `*${quantity} EMPANADA${quantity === 1 ? "" : "S"}*`
      );

      item.flavors.forEach((flavor) => {
        lines.push(
          `${flavor.quantity} ${String(flavor.optionName || "").trim().toUpperCase()}`
        );
      });

      const freeQty =
        includedFreeQtyForItem(
          item
        );

      if (freeQty > 0) {
        lines.push(
          `🎁 PROMO: ${freeQty} EMPANADA${freeQty === 1 ? "" : "S"} GRATIS`
        );
        lines.push(
          `Ahorrás: ${money(itemPromoSavings(item))}`
        );
      }

      lines.push(
        `Subtotal: *${money(itemEffectiveTotal(item))}*`
      );
      lines.push("");
      return;
    }

    const quantity = Number(item.quantity || 1);
    const productName =
      String(item.productName || "Producto")
        .trim()
        .toUpperCase();

    const sizeOption = item.options.find((option) => {
      const group =
        String(option.groupName || "")
          .trim()
          .toUpperCase();

      return (
        group.includes("TAMANO") ||
        group.includes("TAMA\u00d1O")
      );
    });

    const sizeName =
      sizeOption
        ? String(sizeOption.optionName || "")
            .trim()
            .toUpperCase()
        : "";

    let title =
      `${quantity} ${productName}`;

    if (sizeName) {
      title += ` - ${sizeName}`;
    }

    lines.push(`*${title}*`);

    item.options.forEach((option) => {
      if (option === sizeOption) {
        return;
      }

      const optionName =
        String(option.optionName || "").trim();

      if (!optionName) {
        return;
      }

      const extra =
        Number(option.price || 0);

      lines.push(
        extra > 0
          ? `+ ${optionName} - ${money(extra)}`
          : `+ ${optionName}`
      );
    });

    if (Number(item.promoPercent || 0) > 0) {
      lines.push(`PROMO APLICADA: -${Number(item.promoPercent)}%`);
    }

    const includedFree =
      includedFreeQtyForItem(
        item
      );

    if (includedFree > 0) {
      lines.push(
        `🎁 PROMO: ${includedFree} UNIDAD${includedFree === 1 ? "" : "ES"} GRATIS`
      );
      lines.push(
        `Ahorrás: ${money(itemPromoSavings(item))}`
      );
    }

    lines.push(
      `Subtotal: *${money(itemEffectiveTotal(item))}*`
    );
    lines.push("");
  });

  const gifts=cartGiftItems();
  if(gifts.length){
    lines.push("🎁 *REGALO PROMO*");
    gifts.forEach(gift=>{
      lines.push(`${gift.quantity} ${String(gift.productName||"").trim().toUpperCase()} - GRATIS`);
    });
    lines.push("");
  }

  const notes =
    customerNotes.value.trim();

  if (notes) {
    lines.push("\ud83d\udcdd *OBSERVACIONES*");
    lines.push(`*${notes.toUpperCase()}*`);
    lines.push("");
  }

  lines.push(
    `\ud83d\udcb5 *TOTAL: ${money(cartGrandTotal())}*`
  );
  lines.push("");

  lines.push("\ud83d\udc64 *CLIENTE*");
  lines.push(customerName.value.trim());
  lines.push(customerPhone.value.trim());
  lines.push("");

  if (deliveryType.value === "pickup") {
    lines.push("\ud83c\udfea *RETIRO EN EL LOCAL*");

    const pickupAddress =
      fulfillmentSettings().pickupAddress;

    if (pickupAddress) {
      lines.push(
        `Dirección: ${pickupAddress}`
      );
    }
  } else {
    lines.push("\ud83d\udef5 *DELIVERY*");
    lines.push(
      `Direccion: ${customerAddress.value.trim()}`
    );

    const reference =
      customerReference.value.trim();

    if (reference) {
      lines.push(`Referencia: ${reference}`);
    }

  }

  if (paymentAppliesToOrder()) {
    lines.push("");
    lines.push("\ud83d\udcb3 *PAGO*");
    if (paymentMethod.value === "cash") {
      lines.push("Efectivo");
      if (!isKechuPaymentMenu() && cashAmount.value) lines.push(`Paga con: ${money(Number(cashAmount.value))}`);
    } else {
      lines.push(isKechuPaymentMenu() ? "Transferencia" : "Transferencia / Débito");
    }
  }

  lines.push("");
  lines.push("--------------------");
  lines.push(`*Pedido realizado desde ${business?.name || "DENEXA"}*`);

  return lines.join("\n");
}

function whatsappOrderUrl() {
  return (
    `https://wa.me/${WHATSAPP_ORDER_PHONE}` +
    `?text=${encodeURIComponent(whatsappOrderMessage())}`
  );
}

checkoutForm.addEventListener(
  "submit",
  async (event) => {
    event.preventDefault();
    hideCheckoutError();

    if (!cart.length) {
      showCheckoutError(
        "El carrito est\u00e1 vac\u00edo."
      );
      return;
    }

    if (!customerName.value.trim()) {
      showCheckoutError(
        "Escrib\u00ed tu nombre."
      );
      return;
    }

    if (!customerPhone.value.trim()) {
      showCheckoutError(
        "Escrib\u00ed tu tel\u00e9fono."
      );
      return;
    }

    const fulfillment =
      fulfillmentSettings();

    if (
      deliveryType.value === "delivery" &&
      !fulfillment.deliveryEnabled
    ) {
      showCheckoutError(
        "El delivery no está disponible en este momento."
      );
      configureFulfillmentOptions();
      return;
    }

    if (
      deliveryType.value === "pickup" &&
      !fulfillment.pickupEnabled
    ) {
      showCheckoutError(
        "El retiro en el local no está disponible en este momento."
      );
      configureFulfillmentOptions();
      return;
    }

    if (
      deliveryType.value === "delivery" &&
      !customerAddress.value.trim()
    ) {
      showCheckoutError(
        "Escrib\u00ed la direcci\u00f3n de entrega."
      );
      return;
    }

    if (
      !isKechuPaymentMenu() &&
      paymentAppliesToOrder() &&
      paymentMethod.value === "cash" &&
      cashAmount.value &&
      Number(cashAmount.value) < cartGrandTotal()
    ) {
      showCheckoutError(
        "El monto en efectivo no puede ser menor al total."
      );
      return;
    }

    if (paymentAppliesToOrder() && !["cash", "transfer"].includes(paymentMethod.value)) {
      showCheckoutError("Elegí la forma de pago.");
      return;
    }

    confirmOrderButton.disabled = true;
    confirmOrderButton.textContent =
      "Verificando disponibilidad...";

    try {
      if (!(await requireOrderingOpen({ fresh: true }))) {
        confirmOrderButton.disabled = false;
        confirmOrderButton.textContent =
          "Confirmar pedido";
        return;
      }

      confirmOrderButton.textContent =
        "Enviando pedido...";

      const order =
        await saveOrderToSupabase();

      const whatsappUrl =
        whatsappOrderUrl();

      closeCheckoutModal();
      // Keep a visible, real link in case Instagram blocks the automatic handoff.
      const whatsappLink = document.getElementById("orderWhatsappLink");
      whatsappLink.href = whatsappUrl;
      document.getElementById("orderSuccessReference").textContent = `Pedido #${order.id}`;
      orderSuccessModal.classList.add("open");
      orderSuccessModal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");

      cart = [];
      saveCart();
      updateCartBar();

      checkoutForm.reset();
      configureFulfillmentOptions();
      paymentMethod.value = "cash";
      syncDeliveryFields();
      syncPaymentFields();

      window.location.href =
        whatsappUrl;

    } catch (error) {
      console.error(
        "Error confirmando pedido:",
        error
      );

      showCheckoutError(
        error.message === "ORDER_STATUS_NETWORK"
          ? "No pudimos verificar la conexión con el comercio. Tus productos siguen en el carrito; esperá unos segundos y volvé a intentar."
          : "No se pudo completar el pedido. Tus productos siguen en el carrito. Revisá tu conexión y volvé a intentar."
      );
    } finally {
      confirmOrderButton.disabled = false;
      confirmOrderButton.textContent =
        "Confirmar pedido";
    }
  }
);

function selectFulfillmentMode(mode) {
  if (!deliveryType) return;

  const settings = fulfillmentSettings();
  const allowed =
    mode === "delivery"
      ? settings.deliveryEnabled
      : mode === "pickup"
        ? settings.pickupEnabled
        : false;

  if (!allowed) return;

  const hasOption = [...deliveryType.options].some(
    (option) => option.value === mode
  );

  if (!hasOption) {
    configureFulfillmentOptions();
  }

  deliveryType.value = mode;

  // Sincroniza inmediatamente la interfaz y también dispara el
  // change nativo para conservar cualquier lógica existente.
  syncDeliveryFields();
  deliveryType.dispatchEvent(new Event("change", { bubbles: true }));
}

if (deliveryModeButton) {
  deliveryModeButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    selectFulfillmentMode("delivery");
  });
}

if (pickupModeButton) {
  pickupModeButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    selectFulfillmentMode("pickup");
  });
}

// Respaldo por delegación: mejora la respuesta táctil en Chrome móvil
// incluso si el contenido del checkout se re-renderiza.
if (fulfillmentButtons) {
  fulfillmentButtons.addEventListener("click", (event) => {
    const button = event.target.closest("[data-fulfillment]");
    if (!button) return;
    event.preventDefault();
    selectFulfillmentMode(button.dataset.fulfillment);
  });
}

deliveryType.addEventListener(
  "change",
  syncDeliveryFields
);

paymentMethod.addEventListener(
  "change",
  syncPaymentFields
);

closeCheckoutButton.addEventListener(
  "click",
  closeCheckoutModal
);

document
  .querySelector("[data-close-checkout]")
  ?.addEventListener(
    "click",
    closeCheckoutModal
  );

closeSuccessButton.addEventListener(
  "click",
  () => {
    orderSuccessModal.classList.remove("open");
    orderSuccessModal.setAttribute(
      "aria-hidden",
      "true"
    );
    document.body.classList.remove("modal-open");
  }
);


function enterStore() {
  if (!welcomeScreen) {
    return;
  }

  if (appShell) {
    appShell.style.visibility = "visible";
    appShell.style.opacity = "1";
  }

  welcomeScreen.classList.add("is-leaving");

  document.body.classList.remove("welcome-open");
  document.body.classList.remove("modal-open");
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";

  window.setTimeout(() => {
    welcomeScreen.style.display = "none";
    welcomeScreen.setAttribute(
      "aria-hidden",
      "true"
    );
  }, 180);

  window.scrollTo(0, 0);
}

document.body.classList.add("welcome-open");

/*
  V92 - BOTÓN DE PORTADA
  No esperamos una consulta de red antes de abrir el menú.
  La portada ya tiene en memoria el estado del comercio y además
  ese estado se refresca periódicamente.

  Esto evita que un toque parezca "no hacer nada" por una demora,
  error de red o comportamiento táctil del navegador móvil.
*/
let enteringStore = false;

async function handleEnterStore(event) {
  event?.preventDefault?.();
  event?.stopPropagation?.();

  if (
    enteringStore ||
    !enterStoreButton ||
    enterStoreButton.disabled
  ) {
    return;
  }

  if (!orderingIsOpen()) {
    showOrderingClosedMessage();

    // Actualizamos en segundo plano por si el estado cambió.
    refreshOrderingStatusFromSupabase();
    return;
  }

  enteringStore = true;
  enterStoreButton.disabled = true;

  // Abrimos de inmediato.
  enterStore();

  // Verificación no bloqueante del estado real.
  refreshOrderingStatusFromSupabase()
    .catch(() => {})
    .finally(() => {
      window.setTimeout(() => {
        enteringStore = false;
        enterStoreButton.disabled = false;
      }, 700);
    });
}

enterStoreButton?.addEventListener(
  "click",
  handleEnterStore
);


closeProductButton.addEventListener(
  "click",
  closeProductModal
);

document
  .querySelector("[data-close-product]")
  ?.addEventListener(
    "click",
    closeProductModal
  );

cartButton.addEventListener(
  "click",
  async () => {
    if (!(await requireOrderingOpen())) {
      return;
    }

    /*
      V75:
      requireOrderingOpen() también actualiza en este momento
      toda la configuración de la promoción desde Supabase.
      Así el carrito siempre calcula el beneficio vigente,
      aunque el comercio haya cambiado la promo con la web
      del cliente ya abierta.
    */
    openCartModal();
  }
);

closeCartButton.addEventListener(
  "click",
  closeCartModal
);

document
  .querySelector("[data-close-cart]")
  ?.addEventListener(
    "click",
    closeCartModal
  );

continueOrderButton.addEventListener(
  "click",
  async () => {
    if (!(await requireOrderingOpen())) {
      return;
    }

    if (!cart.length) {
      showToast(
        "Agregá al menos un producto antes de continuar."
      );
      return;
    }

    closeCartModal();
    openCheckoutModal();
  }
);

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (orderSuccessModal.classList.contains("open")) {
      return;
    }

    if (checkoutModal.classList.contains("open")) {
      closeCheckoutModal();
      return;
    }

    if (productModal.classList.contains("open")) {
      closeProductModal();
      return;
    }

    if (cartModal.classList.contains("open")) {
      closeCartModal();
    }
  }
);


const promoJumpButton = document.getElementById("promoJumpButton");
promoJumpButton?.addEventListener("click", (event) => {
  event.preventDefault();
  goToPromoProducts();
});

loadStore();

window.setInterval(
  () => {
    if (business?.id && !document.hidden) {
      refreshOrderingStatusFromSupabase();
    }
  },
  10000
);

