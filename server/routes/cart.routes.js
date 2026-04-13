const express = require("express");
const { auth } = require("../middleware/auth");
const { readCollection, writeCollection } = require("../utils/db");

const router = express.Router();

function normalizeItems(items) {
  return (items || [])
    .map((item) => ({
      productId: String(item.productId || ""),
      quantity: 1
    }))
    .filter((item) => item.productId);
}

async function getUserCart(userId) {
  const carts = await readCollection("carts.json", []);
  let cart = carts.find((c) => c.userId === userId);

  if (!cart) {
    cart = { userId, items: [] };
    carts.push(cart);
    await writeCollection("carts.json", carts);
  }

  return { cart, carts };
}

router.get("/", auth, async (req, res, next) => {
  try {
    const { cart } = await getUserCart(req.user.id);
    res.json({ cart });
  } catch (error) {
    next(error);
  }
});

router.post("/sync", auth, async (req, res, next) => {
  try {
    const guestItems = normalizeItems(req.body.guestItems || []);
    const { cart, carts } = await getUserCart(req.user.id);

    const map = new Map();
    for (const item of cart.items) {
      map.set(item.productId, 1);
    }
    for (const item of guestItems) {
      map.set(item.productId, 1);
    }

    cart.items = Array.from(map.entries()).map(([productId, quantity]) => ({
      productId,
      quantity
    }));

    const index = carts.findIndex((c) => c.userId === req.user.id);
    carts[index] = cart;
    await writeCollection("carts.json", carts);

    return res.json({ cart });
  } catch (error) {
    return next(error);
  }
});

router.post("/items", auth, async (req, res, next) => {
  try {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ message: "Не передан productId" });
    }

    const products = await readCollection("products.json", []);
    const exists = products.some((p) => p.id === productId);
    if (!exists) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    const { cart, carts } = await getUserCart(req.user.id);
    const item = cart.items.find((i) => i.productId === productId);

    if (!item) {
      cart.items.push({
        productId,
        quantity: 1
      });
    }

    const index = carts.findIndex((c) => c.userId === req.user.id);
    carts[index] = cart;
    await writeCollection("carts.json", carts);

    return res.json({ cart });
  } catch (error) {
    return next(error);
  }
});

router.put("/items/:productId", auth, async (req, res, next) => {
  try {
    const quantity = Math.max(1, Number(req.body.quantity || 1));
    const { cart, carts } = await getUserCart(req.user.id);
    const item = cart.items.find((i) => i.productId === req.params.productId);

    if (!item) {
      return res.status(404).json({ message: "Товар не найден в корзине" });
    }

    item.quantity = quantity;
    const index = carts.findIndex((c) => c.userId === req.user.id);
    carts[index] = cart;
    await writeCollection("carts.json", carts);

    return res.json({ cart });
  } catch (error) {
    return next(error);
  }
});

router.delete("/items/:productId", auth, async (req, res, next) => {
  try {
    const { cart, carts } = await getUserCart(req.user.id);
    cart.items = cart.items.filter((i) => i.productId !== req.params.productId);

    const index = carts.findIndex((c) => c.userId === req.user.id);
    carts[index] = cart;
    await writeCollection("carts.json", carts);

    return res.json({ cart });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
