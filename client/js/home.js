(function () {
  const { api, formatPrice, productImage } = window.EasyFintaAPI;

  const productsWrap = document.getElementById("products");
  const searchInput = document.getElementById("searchInput");
  const searchBtn = document.getElementById("searchBtn");

  function fadeToImage(img, src) {
    if (!img || img.src.endsWith(src)) return;
    img.classList.add("is-fading");
    setTimeout(() => {
      img.src = src;
      img.classList.remove("is-fading");
    }, 170);
  }

  function setupHoverSlider(root) {
    const imagesRaw = root.dataset.images || "";
    const images = imagesRaw ? JSON.parse(decodeURIComponent(imagesRaw)) : [];
    const img = root.querySelector("img");
    if (!img || images.length < 2) return;

    let index = 0;
    let timer = null;

    root.addEventListener("mouseenter", () => {
      if (timer) return;
      timer = setInterval(() => {
        index = (index + 1) % images.length;
        fadeToImage(img, images[index]);
      }, 900);
    });

    root.addEventListener("mouseleave", () => {
      clearInterval(timer);
      timer = null;
      index = 0;
      fadeToImage(img, images[0]);
    });
  }

  function discountMarkup(product) {
    if (!product.oldPrice || product.oldPrice <= product.price) return "";
    const discount = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
    return `
      <div class="muted" style="display:flex;gap:8px;align-items:center;margin-top:2px;">
        <span class="old-price">${formatPrice(product.oldPrice)}</span>
        <span class="discount-badge">-${discount}%</span>
      </div>
    `;
  }

  function productCard(product) {
    const images = product.images || [];
    const mainImage = productImage(product);
    const safeImages = encodeURIComponent(JSON.stringify(images));

    return `
      <article class="card">
        ${
          mainImage
            ? `<div class="product-slider" data-images="${safeImages}">
                 <img class="product-image" src="${mainImage}" alt="${product.title}" />
               </div>`
            : `<div class="image-placeholder"></div>`
        }
        <div class="card-body">
          <h3 class="product-title">${product.title}</h3>
          <p class="muted">${product.category}</p>
          <p class="price">${formatPrice(product.price)}</p>
          ${discountMarkup(product)}
          <a class="btn product-card-btn" href="/pages/product.html?id=${product.id}">Открыть</a>
        </div>
      </article>
    `;
  }

  async function loadProducts() {
    try {
      const query = encodeURIComponent((searchInput?.value || "").trim());
      const { products } = await api(`/products${query ? `?search=${query}` : ""}`, { method: "GET" });

      if (!products.length) {
        productsWrap.innerHTML = `<p class="notice">По вашему запросу ничего не найдено.</p>`;
        return;
      }

      productsWrap.innerHTML = products.map(productCard).join("");
      document.querySelectorAll(".product-slider").forEach(setupHoverSlider);
    } catch (error) {
      productsWrap.innerHTML = `<p class="notice">Ошибка загрузки: ${error.message}</p>`;
    }
  }

  searchBtn?.addEventListener("click", loadProducts);
  searchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadProducts();
  });

  loadProducts();
})();

