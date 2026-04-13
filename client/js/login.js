(function () {
  const { api, setToken, setUser } = window.EasyFintaAPI;
  const { syncGuestCartToServer } = window.EasyFintaMain;

  const form = document.getElementById("loginForm");
  const message = document.getElementById("message");

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.classList.add("hidden");

    const email = form.email.value.trim();
    const password = form.password.value;

    try {
      const { token, user } = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      setToken(token);
      setUser(user);
      await syncGuestCartToServer();
      showMessage("Вход выполнен");

      setTimeout(() => {
        window.location.href = "/index.html";
      }, 500);
    } catch (error) {
      showMessage(error.message);
    }
  });
})();

