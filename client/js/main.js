(function () {
  const {
    api,
    getToken,
    setToken,
    getUser,
    setUser,
    getGuestCart,
    setGuestCart,
  } = window.EasyFintaAPI;

  let profileHoverTimeout = null;

  function qs(id) {
    return document.getElementById(id);
  }

  function bindUserNameHover(user) {
    const userName = qs("userName");
    if (!userName || !user) return;

    userName.textContent = user.name;
    userName.onmouseenter = () => {
      if (profileHoverTimeout) clearTimeout(profileHoverTimeout);
      userName.textContent = "Профиль";
    };
    userName.onmouseleave = () => {
      if (profileHoverTimeout) clearTimeout(profileHoverTimeout);
      profileHoverTimeout = setTimeout(() => {
        const latest = getUser();
        userName.textContent = latest?.name || "";
      }, 350);
    };
  }

  function updateNav() {
    const user = getUser();
    const guestLinks = qs("guestLinks");
    const userLinks = qs("userLinks");
    const adminLink = qs("adminLink");
    const userName = qs("userName");

    if (guestLinks) guestLinks.classList.toggle("hidden", !!user);
    if (userLinks) userLinks.classList.toggle("hidden", !user);
    if (adminLink) adminLink.classList.toggle("hidden", !user?.isAdmin);
    if (userName) userName.textContent = user ? user.name : "";
    if (user) bindUserNameHover(user);
  }

  async function syncGuestCartToServer() {
    const token = getToken();
    const guestItems = getGuestCart();
    if (!token || !guestItems.length) return;

    try {
      await api("/cart/sync", {
        method: "POST",
        body: JSON.stringify({ guestItems }),
      });
      setGuestCart([]);
    } catch (error) {
      console.warn("Не удалось синхронизировать корзину:", error.message);
    }
  }

  async function bootstrapUser() {
    const token = getToken();
    if (!token) {
      setUser(null);
      updateNav();
      return;
    }

    try {
      const { user } = await api("/auth/me");
      setUser(user);
      await syncGuestCartToServer();
    } catch {
      setToken("");
      setUser(null);
    }

    updateNav();
  }

  function bindLogout() {
    const logoutBtn = qs("logoutBtn");
    if (!logoutBtn) return;

    logoutBtn.addEventListener("click", () => {
      setToken("");
      setUser(null);
      updateNav();
      window.location.href = "/index.html";
    });
  }

  window.EasyFintaMain = {
    updateNav,
    syncGuestCartToServer,
  };

  bindLogout();
  bootstrapUser();
})();
