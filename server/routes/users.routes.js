const express = require("express");
const { auth } = require("../middleware/auth");
const { readCollection, writeCollection } = require("../utils/db");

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

router.get("/profile", auth, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.put("/profile", auth, async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Имя не может быть пустым" });
    }

    const users = await readCollection("users.json", []);
    const index = users.findIndex((u) => u.id === req.user.id);
    if (index === -1) {
      return res.status(404).json({ message: "Пользователь не найден" });
    }

    users[index].name = String(name).trim();
    await writeCollection("users.json", users);

    return res.json({ user: sanitizeUser(users[index]) });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

