const API_BASE = "/api";

function getToken() {
  return localStorage.getItem("easyfinta_token") || "";
}

function setToken(token) {
  if (token) {
    localStorage.setItem("easyfinta_token", token);
  } else {
    localStorage.removeItem("easyfinta_token");
  }
}

function getUser() {
  const raw = localStorage.getItem("easyfinta_user");
  return raw ? JSON.parse(raw) : null;
}

function setUser(user) {
  if (user) {
    localStorage.setItem("easyfinta_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("easyfinta_user");
  }
}

function getGuestCart() {
  const raw = localStorage.getItem("easyfinta_guest_cart");
  return raw ? JSON.parse(raw) : [];
}

function setGuestCart(items) {
  localStorage.setItem("easyfinta_guest_cart", JSON.stringify(items || []));
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Ошибка запроса");
  }

  return data;
}

function formatPrice(value) {
  return `${Number(value || 0).toLocaleString("ru-RU")} ₽`;
}

function productImage(product) {
  return product.images?.[0] || "";
}

window.EasyFintaAPI = {
  api,
  getToken,
  setToken,
  getUser,
  setUser,
  getGuestCart,
  setGuestCart,
  formatPrice,
  productImage
};

