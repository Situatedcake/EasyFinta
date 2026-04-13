(function () {
  const { api, getToken, getGuestCart, setGuestCart, formatPrice } = window.EasyFintaAPI;
  const wrap = document.getElementById("productWrap");
  const message = document.getElementById("message");

  let isAddedToCart = false;

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  function hideMessage() {
    message.classList.add("hidden");
    message.textContent = "";
  }

  function fadeToImage(img, src) {
    if (!img || img.src.endsWith(src)) return;
    img.classList.add("is-fading");
    setTimeout(() => {
      img.src = src;
      img.classList.remove("is-fading");
    }, 170);
  }

  async function addToCart(productId) {
    hideMessage();
    const token = getToken();

    try {
      if (token) {
        await api("/cart/items", {
          method: "POST",
          body: JSON.stringify({ productId, quantity: 1 })
        });
      } else {
        const cart = getGuestCart();
        const item = cart.find((i) => i.productId === productId);
        if (!item) {
          cart.push({ productId, quantity: 1 });
          setGuestCart(cart);
        }
      }

      const btn = document.getElementById("addToCartBtn");
      if (btn) {
        btn.textContent = "Товар добавлен";
        btn.classList.add("secondary");
      }
      isAddedToCart = true;
      showMessage("Товар добавлен в корзину");
    } catch (error) {
      showMessage(error.message);
    }
  }

  function setupSlider(images) {
    const main = document.getElementById("mainProductImage");
    const prev = document.getElementById("sliderPrev");
    const next = document.getElementById("sliderNext");

    if (!main || images.length < 2) return;

    let index = 0;

    function showIndex(i) {
      index = (i + images.length) % images.length;
      fadeToImage(main, images[index]);
    }

    prev?.addEventListener("click", () => showIndex(index - 1));
    next?.addEventListener("click", () => showIndex(index + 1));

    document.querySelectorAll(".thumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.index || 0);
        showIndex(i);
      });
    });
  }

  function discountMarkup(product) {
    if (!product.oldPrice || product.oldPrice <= product.price) return "";
    const discount = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
    return `
      <div style="display:flex;gap:10px;align-items:center;">
        <span class="old-price">${formatPrice(product.oldPrice)}</span>
        <span class="discount-badge">-${discount}%</span>
      </div>
    `;
  }

  async function loadProduct() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!id) {
      wrap.innerHTML = `<p class="notice">Товар не выбран</p>`;
      return;
    }

    try {
      const { product } = await api(`/products/${id}`, { method: "GET" });
      const images = product.images?.length ? product.images : [""];
      const first = images[0];
      const hasSlider = images.filter(Boolean).length > 1;

      wrap.innerHTML = `
        <article class="card">
          <div class="product-page-layout">
            <div class="product-gallery">
              <div id="productSliderArea" class="product-slider">
                ${
                  first
                    ? `<img id="mainProductImage" class="product-image" src="${first}" alt="${product.title}" />`
                    : `<div class="image-placeholder"></div>`
                }
                ${
                  hasSlider
                    ? `<button id="sliderPrev" class="slider-btn prev" type="button" aria-label="Предыдущее фото">‹</button>
                       <button id="sliderNext" class="slider-btn next" type="button" aria-label="Следующее фото">›</button>`
                    : ""
                }
              </div>
              ${
                hasSlider
                  ? `<div class="thumb-row">
                    ${images
                      .map(
                        (img, idx) => `
                        <button class="thumb-btn" type="button" data-index="${idx}">
                          <img src="${img}" alt="${product.title} ${idx + 1}" />
                        </button>
                      `
                      )
                      .join("")}
                  </div>`
                  : ""
              }
            </div>
            <div class="card-body">
              <h1 class="section-title">${product.title}</h1>
              <p class="muted">${product.category}</p>
              <p>${product.description}</p>
              <p class="price">${formatPrice(product.price)}</p>
              ${discountMarkup(product)}
              <button class="btn" id="addToCartBtn">Добавить в корзину</button>
            </div>
          </div>
        </article>
      `;

      setupSlider(images.filter(Boolean));
      document.getElementById("addToCartBtn")?.addEventListener("click", () => {
        if (isAddedToCart) {
          window.location.href = "/pages/cart.html";
          return;
        }
        addToCart(product.id);
      });
    } catch (error) {
      wrap.innerHTML = `<p class="notice">Ошибка: ${error.message}</p>`;
    }
  }

  loadProduct();
})();

