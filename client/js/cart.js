(function () {
  const { api, getToken, getGuestCart, setGuestCart, formatPrice } = window.EasyFintaAPI;

  const list = document.getElementById("cartList");
  const totalEl = document.getElementById("cartTotal");
  const addressInput = document.getElementById("addressInput");
  const checkoutBtn = document.getElementById("checkoutBtn");
  const message = document.getElementById("message");

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  function hideMessage() {
    message.classList.add("hidden");
    message.textContent = "";
  }

  function itemRow(item, product) {
    return `
      <div class="cart-item">
        <div>
          <strong>${product?.title || "Неизвестный товар"}</strong>
          <div class="muted">${formatPrice(product?.price || 0)}</div>
        </div>
        <div class="form-row">
          <button class="btn danger" data-action="remove" data-id="${item.productId}">Удалить</button>
        </div>
      </div>
    `;
  }

  async function loadCart() {
    const token = getToken();
    hideMessage();

    try {
      const productsResp = await api("/products", { method: "GET" });
      const products = productsResp.products || [];
      const byId = Object.fromEntries(products.map((p) => [p.id, p]));

      let items = [];
      if (token) {
        const { cart } = await api("/cart", { method: "GET" });
        items = cart.items || [];
      } else {
        items = getGuestCart();
      }

      if (!items.length) {
        list.innerHTML = `<p class="notice">Корзина пуста</p>`;
        totalEl.textContent = formatPrice(0);
        return;
      }

      list.innerHTML = items.map((item) => itemRow(item, byId[item.productId])).join("");

      const total = items.reduce((sum, item) => {
        const product = byId[item.productId];
        return sum + (product?.price || 0) * (item.quantity || 1);
      }, 0);

      totalEl.textContent = formatPrice(total);
    } catch (error) {
      list.innerHTML = `<p class="notice">Ошибка загрузки корзины: ${error.message}</p>`;
    }
  }

  async function removeItem(productId) {
    const token = getToken();

    if (token) {
      await api(`/cart/items/${productId}`, { method: "DELETE" });
      await loadCart();
      return;
    }

    const cart = getGuestCart().filter((i) => i.productId !== productId);
    setGuestCart(cart);
    await loadCart();
  }

  list.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-id]");
    if (!btn) return;

    try {
      await removeItem(btn.dataset.id);
    } catch (error) {
      showMessage(error.message);
    }
  });

  checkoutBtn.addEventListener("click", async () => {
    hideMessage();
    const token = getToken();
    if (!token) {
      showMessage("Для оформления заказа нужно войти в аккаунт");
      return;
    }

    try {
      await api("/orders", {
        method: "POST",
        body: JSON.stringify({ address: addressInput.value || "" })
      });
      showMessage("Заказ успешно оформлен");
      addressInput.value = "";
      await loadCart();
    } catch (error) {
      showMessage(error.message);
    }
  });

  loadCart();
})();

