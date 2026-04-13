(function () {
  const { api, getUser, getToken, formatPrice } = window.EasyFintaAPI;

  const message = document.getElementById("message");
  const usersBox = document.getElementById("usersBox");
  const ordersBox = document.getElementById("ordersBox");
  const productsBox = document.getElementById("productsBox");
  const form = document.getElementById("createProductForm");
  const imagePreview = document.getElementById("imagePreview");
  const editorTitle = document.getElementById("productEditorTitle");
  const submitBtn = document.getElementById("productSubmitBtn");
  const cancelEditBtn = document.getElementById("cancelEditBtn");

  let productsCache = [];
  let editingProductId = null;
  let editingExistingImages = [];
  let newFiles = [];

  const statusLabel = {
    "создано": "создано",
    "в сборке": "в сборке",
    "в пути": "в пути",
    "готово к выдаче": "готов к выдаче",
    "готов к выдаче": "готов к выдаче",
    "завершен": "завершен",
    new: "создано",
    processing: "в сборке",
    in_transit: "в пути",
    done: "готов к выдаче",
    completed: "завершен",
    created: "создано",
    assembling: "в сборке",
    ready_for_pickup: "готов к выдаче"
  };

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  function hideMessage() {
    message.classList.add("hidden");
    message.textContent = "";
  }

  function renderEditorPreview() {
    const existingMarkup = editingExistingImages.map(
      (src, idx) => `
      <div class="admin-preview-item">
        <img src="${src}" alt="Старое фото ${idx + 1}" />
        <button type="button" class="admin-preview-remove" data-remove-existing="${idx}" aria-label="Удалить фото">×</button>
      </div>
    `
    );

    const newMarkup = newFiles.map((file, idx) => {
      const url = URL.createObjectURL(file);
      return `
        <div class="admin-preview-item">
          <img src="${url}" alt="${file.name}" />
          <span class="admin-preview-badge">NEW</span>
          <button type="button" class="admin-preview-remove" data-remove-new="${idx}" aria-label="Удалить новое фото">×</button>
        </div>
      `;
    });

    imagePreview.innerHTML = [...existingMarkup, ...newMarkup].join("");
  }

  function setCreateMode() {
    editingProductId = null;
    editingExistingImages = [];
    newFiles = [];
    editorTitle.textContent = "Добавить товар";
    submitBtn.textContent = "Добавить";
    cancelEditBtn.classList.add("hidden");
    form.reset();
    imagePreview.innerHTML = "";
  }

  function setEditMode(product) {
    editingProductId = product.id;
    editingExistingImages = (product.images || []).slice();
    newFiles = [];

    editorTitle.textContent = "Редактировать товар";
    submitBtn.textContent = "Сохранить";
    cancelEditBtn.classList.remove("hidden");

    form.title.value = product.title || "";
    form.description.value = product.description || "";
    form.price.value = product.price || "";
    form.oldPrice.value = product.oldPrice || "";
    form.category.value = product.category || "";
    form.images.value = "";

    renderEditorPreview();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function sendProductForm(formData) {
    const token = getToken();
    const url = editingProductId ? `/api/admin/products/${editingProductId}` : "/api/admin/products";
    const method = editingProductId ? "PUT" : "POST";

    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || "Ошибка сохранения товара");
    }
    return data;
  }

  function discountView(product) {
    if (!product.oldPrice || product.oldPrice <= product.price) return "";
    const percent = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
    return `<span class="muted"><s>${formatPrice(product.oldPrice)}</s> | скидка ${percent}%</span>`;
  }

  async function loadData() {
    hideMessage();
    try {
      const [usersResp, ordersResp, productsResp] = await Promise.all([
        api("/admin/users", { method: "GET" }),
        api("/admin/orders", { method: "GET" }),
        api("/products", { method: "GET" })
      ]);

      productsCache = productsResp.products || [];

      usersBox.innerHTML = (usersResp.users || [])
        .map(
          (u) => `
          <div class="admin-row">
            <div>${u.name} (${u.email})</div>
            <div>${u.isAdmin ? "admin" : "user"}</div>
          </div>
        `
        )
        .join("");

      ordersBox.innerHTML = (ordersResp.orders || [])
        .map(
          (o) => `
          <div class="admin-row">
            <div>
              <strong>${o.id}</strong> | ${formatPrice(o.total)} | ${statusLabel[o.status] || o.status}
            </div>
            <div class="form-row">
              <select data-order-status="${o.id}">
                <option value="создано" ${o.status === "создано" || o.status === "created" || o.status === "new" ? "selected" : ""}>создано</option>
                <option value="в сборке" ${o.status === "в сборке" || o.status === "assembling" || o.status === "processing" ? "selected" : ""}>в сборке</option>
                <option value="в пути" ${o.status === "в пути" || o.status === "in_transit" ? "selected" : ""}>в пути</option>
                <option value="готов к выдаче" ${o.status === "готово к выдаче" || o.status === "готов к выдаче" || o.status === "ready_for_pickup" || o.status === "done" ? "selected" : ""}>готов к выдаче</option>
                <option value="завершен" ${o.status === "завершен" || o.status === "completed" ? "selected" : ""}>завершен</option>
              </select>
              <button class="btn secondary" data-save-order="${o.id}">Сохранить</button>
            </div>
          </div>
        `
        )
        .join("");

      productsBox.innerHTML = productsCache
        .map(
          (p) => `
          <div class="admin-row">
            <div>
              <strong>${p.title}</strong> (${formatPrice(p.price)}) ${discountView(p)}
            </div>
            <div class="form-row" style="margin:0;">
              <button class="btn secondary" data-edit-product="${p.id}">Редактировать</button>
              <button class="btn danger" data-delete-product="${p.id}">Удалить</button>
            </div>
          </div>
        `
        )
        .join("");
    } catch (error) {
      showMessage(error.message);
    }
  }

  document.addEventListener("click", async (e) => {
    const saveOrder = e.target.closest("[data-save-order]");
    const delProduct = e.target.closest("[data-delete-product]");
    const editProduct = e.target.closest("[data-edit-product]");
    const removeExisting = e.target.closest("[data-remove-existing]");
    const removeNew = e.target.closest("[data-remove-new]");

    if (removeExisting) {
      const index = Number(removeExisting.dataset.removeExisting);
      editingExistingImages.splice(index, 1);
      renderEditorPreview();
      return;
    }

    if (removeNew) {
      const index = Number(removeNew.dataset.removeNew);
      newFiles.splice(index, 1);
      renderEditorPreview();
      return;
    }

    if (saveOrder) {
      const id = saveOrder.dataset.saveOrder;
      const statusSelect = document.querySelector(`[data-order-status="${id}"]`);
      try {
        await api(`/admin/orders/${id}/status`, {
          method: "PUT",
          body: JSON.stringify({ status: statusSelect.value })
        });
        showMessage("Статус заказа обновлен");
        await loadData();
      } catch (error) {
        showMessage(error.message);
      }
    }

    if (editProduct) {
      const product = productsCache.find((p) => p.id === editProduct.dataset.editProduct);
      if (product) setEditMode(product);
    }

    if (delProduct) {
      try {
        await api(`/admin/products/${delProduct.dataset.deleteProduct}`, { method: "DELETE" });
        showMessage("Товар удален");
        if (editingProductId === delProduct.dataset.deleteProduct) setCreateMode();
        await loadData();
      } catch (error) {
        showMessage(error.message);
      }
    }
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessage();

    try {
      const fd = new FormData();
      fd.append("title", form.title.value.trim());
      fd.append("description", form.description.value.trim());
      fd.append("price", form.price.value);
      fd.append("oldPrice", form.oldPrice.value);
      fd.append("category", form.category.value.trim());

      if (editingProductId) {
        fd.append("keepImages", JSON.stringify(editingExistingImages));
      }

      newFiles.slice(0, 8).forEach((file) => fd.append("images", file));

      await sendProductForm(fd);
      showMessage(editingProductId ? "Товар сохранен" : "Товар добавлен");
      setCreateMode();
      await loadData();
    } catch (error) {
      showMessage(error.message);
    }
  });

  form?.images?.addEventListener("change", (e) => {
    newFiles = Array.from(e.target.files || []).slice(0, 8);
    renderEditorPreview();
  });

  cancelEditBtn?.addEventListener("click", () => {
    setCreateMode();
  });

  const user = getUser();
  if (!user) {
    window.location.href = "/pages/login.html";
  } else if (!user.isAdmin) {
    window.location.href = "/index.html";
  } else {
    setCreateMode();
    loadData();
  }
})();

