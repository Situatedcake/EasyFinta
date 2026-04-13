const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { auth, JWT_SECRET } = require("../middleware/auth");
const { readCollection, writeCollection, createId } = require("../utils/db");

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isAdmin: !!user.isAdmin,
    createdAt: user.createdAt
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Заполните все поля" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Пароль должен быть не короче 6 символов" });
    }

    const users = await readCollection("users.json", []);
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = users.find((u) => u.email === normalizedEmail);

    if (existing) {
      return res.status(409).json({ message: "Email уже занят" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      id: createId("user"),
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      isAdmin: false,
      createdAt: new Date().toISOString()
    };

    users.push(user);
    await writeCollection("users.json", users);

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

    return res.status(201).json({
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const users = await readCollection("users.json", []);

    const user = users.find((u) => u.email === String(email || "").trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ message: "Неверный email или пароль" });
    }

    // В учебном проекте допускаем два варианта:
    // 1) обычный bcrypt hash, 2) стартовый plain-пароль из seed-данных.
    const isBcrypt = String(user.passwordHash || "").startsWith("$2");
    const isMatch = isBcrypt
      ? await bcrypt.compare(password || "", user.passwordHash)
      : password === user.passwordHash;
    if (!isMatch) {
      return res.status(401).json({ message: "Неверный email или пароль" });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });

    return res.json({
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", auth, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
