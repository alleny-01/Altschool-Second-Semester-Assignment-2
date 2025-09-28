(function () {

  // App state
  let currentPage = 1;
  let itemsPerPage = 6;
  let sortOption = "none"; // "asc", "desc", "newest"
  let activeCategories = [];
  let activePriceFilters = [];
  let cartItems = [];
  let catalog = [];

  // Build catalog by reading DOM
  function buildCatalog() {
    let cards = document.querySelectorAll(".photo-item");
    catalog = [];
    for (let i = 0; i < cards.length; i++) {
      let card = cards[i];
      let category = card.querySelector(".photo-category") ? card.querySelector(".photo-category").textContent.trim() : "";
      let title = card.querySelector(".photo-title") ? card.querySelector(".photo-title").textContent.trim() : "";
      let rawPrice = card.querySelector(".photo-price") ? card.querySelector(".photo-price").textContent.replace(/[^0-9.]/g, "") : "0";
      let price = Number(rawPrice);
      let createdAt = Date.now() - (cards.length - i) * 1000;
      catalog.push({ el: card, category: category, title: title, price: price, createdAt: createdAt });
    }
  }

  function updateCategories() {
    activeCategories = [];
    let checkboxes = document.querySelectorAll(".category-list input[type='checkbox']");
    checkboxes.forEach(cb => {
      if (cb.checked) {
        activeCategories.push(cb.parentElement.textContent.trim());
      }
    });
  }

  function updatePrices() {
    activePriceFilters = [];
    let checkboxes = document.querySelectorAll(".price-filter input[type='checkbox'][name='price']");
    checkboxes.forEach(cb => {
      if (cb.checked) {
        activePriceFilters.push(cb.parentElement.textContent.trim());
      }
    });
  }

  function checkPrice(price) {
    if (activePriceFilters.length === 0) return true;
    for (let i = 0; i < activePriceFilters.length; i++) {
      let txt = activePriceFilters[i].toLowerCase();
      if (txt.includes("lower than")) {
        let match = activePriceFilters[i].match(/(\d+)/);
        if (match && price < Number(match[1])) return true;
      } else if (txt.includes("more than")) {
        let match = activePriceFilters[i].match(/(\d+)/);
        if (match && price > Number(match[1])) return true;
      } else {
        let range = activePriceFilters[i].match(/\$(\d+)\s*-\s*\$(\d+)/);
        if (range) {
          let min = Number(range[1]);
          let max = Number(range[2]);
          if (price >= min && price <= max) return true;
        }
      }
    }
    return false;
  }

  function renderCatalog() {
    // Filter
    let filtered = [];
    for (let i = 0; i < catalog.length; i++) {
      let item = catalog[i];
      let categoryOk = activeCategories.length === 0 || activeCategories.includes(item.category);
      let priceOk = checkPrice(item.price);
      if (categoryOk && priceOk) {
        filtered.push(item);
      }
    }

    // Sort
    if (sortOption === "asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortOption === "desc") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (sortOption === "newest") {
      filtered.sort((a, b) => b.createdAt - a.createdAt);
    }

    // Pagination
    let totalPages = Math.ceil(filtered.length / itemsPerPage);
    if (totalPages < 1) totalPages = 1;
    if (currentPage > totalPages) currentPage = totalPages;

    let start = (currentPage - 1) * itemsPerPage;
    let visibleItems = filtered.slice(start, start + itemsPerPage);

    // Hide all
    catalog.forEach(item => {
      item.el.style.display = "none";
    });

    // Show only visible
    visibleItems.forEach(item => {
      item.el.style.display = "";
    });

    // Pagination UI
    let pagination = document.querySelector(".pagination");
    if (pagination) {
      let buttons = pagination.querySelectorAll("button");
      buttons.forEach(b => b.classList.remove("active"));
      buttons.forEach(b => {
        if (b.textContent.trim() === String(currentPage)) {
          b.classList.add("active");
        }
      });
    }
  }

  function setupSort() {
    let dropdown = document.querySelector(".sort-dropdown");
    if (dropdown) {
      dropdown.addEventListener("change", function () {
        let val = dropdown.value.toLowerCase();
        if (val.includes("low to high")) {
          sortOption = "asc";
        } else if (val.includes("high to low")) {
          sortOption = "desc";
        } else if (val.includes("newest")) {
          sortOption = "newest";
        } else {
          sortOption = "none";
        }
        currentPage = 1;
        renderCatalog();
      });
    }
  }

  function setupFilters() {
    let categoryChecks = document.querySelectorAll(".category-list input[type='checkbox']");
    categoryChecks.forEach(cb => {
      cb.addEventListener("change", function () {
        updateCategories();
        currentPage = 1;
        renderCatalog();
      });
    });

    let priceChecks = document.querySelectorAll(".price-filter input[type='checkbox'][name='price']");
    priceChecks.forEach(cb => {
      cb.addEventListener("change", function () {
        updatePrices();
        currentPage = 1;
        renderCatalog();
      });
    });
  }

  function setupPagination() {
    let pagination = document.querySelector(".pagination");
    if (pagination) {
      pagination.addEventListener("click", function (e) {
        let btn = e.target.closest("button");
        if (!btn) return;
        let label = btn.textContent.trim();
        if (label === "‹") {
          currentPage = Math.max(1, currentPage - 1);
        } else if (label === "›") {
          currentPage++;
        } else if (!isNaN(label)) {
          currentPage = Number(label);
        }
        renderCatalog();
      });
    }
  }

  function setupCart() {
    let header = document.querySelector(".header");
    if (header) {
      let cartIcon = header.querySelectorAll("img")[1];
      if (!document.querySelector(".cart-badge")) {
        let badge = document.createElement("span");
        badge.className = "cart-badge";
        badge.textContent = "0";
        header.appendChild(badge);
      }
      if (cartIcon) {
        cartIcon.style.cursor = "pointer";
        cartIcon.addEventListener("click", openCart);
      }
    }

    let addButtons = document.querySelectorAll(".photo-add-btn, .add-to-cart-btn");
    addButtons.forEach(btn => {
      btn.addEventListener("click", function (e) {
        let card = e.target.closest(".photo-item");
        let title = "Item";
        let price = 0;
        let thumb = "";
        if (card) {
          let t = card.querySelector(".photo-title");
          if (t) title = t.textContent.trim();
          let p = card.querySelector(".photo-price");
          if (p) price = Number(p.textContent.replace(/[^0-9.]/g, ""));
          let img = card.querySelector("img");
          if (img) thumb = img.getAttribute("src");
        }
        cartItems.push({ title: title, price: price, thumb: thumb });
        updateCartUI();
      });
    });

    let closeBtn = document.querySelector(".cart-close");
    let backdrop = document.querySelector(".cart-backdrop");
    let clearBtn = document.querySelector(".clear-cart-btn");

    if (closeBtn) closeBtn.addEventListener("click", closeCart);
    if (backdrop) backdrop.addEventListener("click", closeCart);
    if (clearBtn) clearBtn.addEventListener("click", function () {
      cartItems = [];
      updateCartUI();
    });
  }

  function updateCartUI() {
    let badge = document.querySelector(".cart-badge");
    if (badge) badge.textContent = String(cartItems.length);

    let itemsContainer = document.querySelector(".cart-items");
    let totalEl = document.querySelector(".cart-total-value");
    if (!itemsContainer || !totalEl) return;

    itemsContainer.innerHTML = "";
    let total = 0;

    cartItems.forEach((item, index) => {
      total += item.price;
      let div = document.createElement("div");
      div.className = "cart-item";
      div.innerHTML = `
        <img class="cart-item-thumb" src="${item.thumb}" alt="${item.title}">
        <div>
          <div class="cart-item-title">${item.title}</div>
          <div class="cart-item-price">$${item.price.toFixed(2)}</div>
        </div>
        <button class="cart-item-remove" data-index="${index}">Remove</button>
      `;
      itemsContainer.appendChild(div);
    });

    totalEl.textContent = "$" + total.toFixed(2);

    let removeBtns = itemsContainer.querySelectorAll(".cart-item-remove");
    removeBtns.forEach(btn => {
      btn.addEventListener("click", function () {
        let idx = Number(btn.getAttribute("data-index"));
        cartItems.splice(idx, 1);
        updateCartUI();
      });
    });
  }

  function openCart() {
    let panel = document.querySelector(".cart-panel");
    let backdrop = document.querySelector(".cart-backdrop");
    if (panel && backdrop) {
      panel.classList.add("open");
      panel.setAttribute("aria-hidden", "false");
      backdrop.hidden = false;
    }
  }

  function closeCart() {
    let panel = document.querySelector(".cart-panel");
    let backdrop = document.querySelector(".cart-backdrop");
    if (panel && backdrop) {
      panel.classList.remove("open");
      panel.setAttribute("aria-hidden", "true");
      backdrop.hidden = true;
    }
  }

  function init() {
    buildCatalog();
    updateCategories();
    updatePrices();
    setupSort();
    setupFilters();
    setupPagination();
    setupCart();

    let filtersToggle = document.querySelector(".filters-toggle");
    let sidebar = document.querySelector(".sidebar");
    let backdropEl = document.querySelector(".cart-backdrop");

    if (filtersToggle && sidebar) {
      filtersToggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
        if (backdropEl) {
          if (sidebar.classList.contains("open")) {
            backdropEl.hidden = false;
            backdropEl.classList.add("filters-open");
          } else {
            backdropEl.hidden = true;
            backdropEl.classList.remove("filters-open");
          }
        }
      });
    }

    if (backdropEl) {
      backdropEl.addEventListener("click", function () {
        if (sidebar && sidebar.classList.contains("open")) {
          sidebar.classList.remove("open");
          backdropEl.classList.remove("filters-open");
        }
      });
    }

    renderCatalog();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
