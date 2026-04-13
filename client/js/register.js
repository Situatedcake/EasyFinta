(function () {
  const { api, setToken, setUser } = window.EasyFintaAPI;
  const { syncGuestCartToServer } = window.EasyFintaMain;

  const form = document.getElementById("registerForm");
  const message = document.getElementById("message");

  function showMessage(text) {
    message.textContent = text;
    message.classList.remove("hidden");
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.classList.add("hidden");

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;

    try {
      const { token, user } = await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password })
      });

      setToken(token);
      setUser(user);
      await syncGuestCartToServer();
      showMessage("Регистрация успешна");

      setTimeout(() => {
        window.location.href = "/index.html";
      }, 500);
    } catch (error) {
      showMessage(error.message);
    }
  });
})();

