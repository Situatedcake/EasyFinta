const jwt = require("jsonwebtoken");
const { readCollection } = require("../utils/db");

const JWT_SECRET = process.env.JWT_SECRET || "easyfinta-secret";

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Нужна авторизация" });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const users = await readCollection("users.json", []);
    const user = users.find((u) => u.id === payload.userId);

    if (!user) {
      return res.status(401).json({ message: "Пользователь не найден" });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Неверный токен" });
  }
}

function adminOnly(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: "Доступ только для администратора" });
  }

  return next();
}

module.exports = { auth, adminOnly, JWT_SECRET };

