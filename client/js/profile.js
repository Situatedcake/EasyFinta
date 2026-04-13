(function () {
  const { api, getUser, setUser, formatPrice } = window.EasyFintaAPI;
  const profileBox = document.getElementById("profileBox");
  const ordersBox = document.getElementById("ordersBox");
  const form = document.getElementById("profileForm");
  const message = document.getElementById("message");

  const statusLabel = {
    "создано": "создано",
    "в сборке": "в сборке",
    "в пути": "в пути",
    "готово к выдаче": "готов к выдаче",
    "готов к выдаче": "готов к выдаче",
    "завершен": "завершен",
    created: "создано",
    assembling: "в сборке",
    in_transit: "в пути",
    ready_for_pickup: "готов к выдаче",
    new: "создано",
    processing: "в сборке",
    done: "готов к выдаче",
    completed: "завершен"
  };

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  async function markOrderCompleted(orderId) {
    try {
      await api(`/orders/${orderId}/complete`, { method: "PUT" });
      showMessage("Заказ отмечен как завершенный");
      await loadProfile();
    } catch (error) {
      showMessage(error.message);
    }
  }

  async function loadProfile() {
    const user = getUser();
    if (!user) {
      window.location.href = "/pages/login.html";
      return;
    }

    try {
      const profileRes = await api("/users/profile", { method: "GET" });
      const ordersRes = await api("/orders/my", { method: "GET" });
      const current = profileRes.user;
      setUser(current);

      profileBox.innerHTML = `
        <p><strong>Имя:</strong> ${current.name}</p>
        <p><strong>Email:</strong> ${current.email}</p>
        <p><strong>Роль:</strong> ${current.isAdmin ? "Администратор" : "Пользователь"}</p>
      `;

      form.name.value = current.name;

      const orders = ordersRes.orders || [];
      if (!orders.length) {
        ordersBox.innerHTML = `<p class="notice">Заказов пока нет</p>`;
      } else {
        ordersBox.innerHTML = orders
          .map(
            (order) => `
            <div class="order-item">
              <div>
                <strong>Заказ ${order.id}</strong>
                <div class="muted">${new Date(order.createdAt).toLocaleString("ru-RU")}</div>
                <div class="muted">Статус: ${statusLabel[order.status] || order.status}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <strong>${formatPrice(order.total)}</strong>
                ${
                  ["готово к выдаче", "готов к выдаче"].includes(order.status)
                    ? `<button class="btn secondary" data-complete-order="${order.id}" type="button">Заказ получен</button>`
                    : ""
                }
              </div>
            </div>
          `
          )
          .join("");
      }
    } catch (error) {
      showMessage(error.message);
    }
  }

  ordersBox?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-complete-order]");
    if (!btn) return;
    markOrderCompleted(btn.dataset.completeOrder);
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const { user } = await api("/users/profile", {
        method: "PUT",
        body: JSON.stringify({ name: form.name.value.trim() })
      });
      setUser(user);
      showMessage("Профиль обновлен");
      await loadProfile();
    } catch (error) {
      showMessage(error.message);
    }
  });

  loadProfile();
})();

