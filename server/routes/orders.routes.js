const express = require("express");
const { auth } = require("../middleware/auth");
const { readCollection, writeCollection, createId } = require("../utils/db");

const router = express.Router();

router.post("/", auth, async (req, res, next) => {
  try {
    const { address } = req.body;
    if (!address || !String(address).trim()) {
      return res.status(400).json({ message: "Укажите адрес доставки" });
    }

    const carts = await readCollection("carts.json", []);
    const products = await readCollection("products.json", []);
    const orders = await readCollection("orders.json", []);

    const cart = carts.find((c) => c.userId === req.user.id) || { userId: req.user.id, items: [] };
    if (!cart.items.length) {
      return res.status(400).json({ message: "Корзина пуста" });
    }

    let total = 0;
    const items = cart.items
      .map((cartItem) => {
        const product = products.find((p) => p.id === cartItem.productId);
        if (!product) return null;

        const quantity = Number(cartItem.quantity || 1);
        total += product.price * quantity;

        return {
          productId: product.id,
          title: product.title,
          price: product.price,
          quantity
        };
      })
      .filter(Boolean);

    const order = {
      id: createId("order"),
      userId: req.user.id,
      items,
      total,
      address: String(address).trim(),
      status: "создано",
      createdAt: new Date().toISOString()
    };

    orders.push(order);
    await writeCollection("orders.json", orders);

    const cartIndex = carts.findIndex((c) => c.userId === req.user.id);
    if (cartIndex !== -1) {
      carts[cartIndex].items = [];
      await writeCollection("carts.json", carts);
    }

    return res.status(201).json({ order });
  } catch (error) {
    return next(error);
  }
});

router.get("/my", auth, async (req, res, next) => {
  try {
    const orders = await readCollection("orders.json", []);
    const myOrders = orders.filter((o) => o.userId === req.user.id);
    res.json({ orders: myOrders });
  } catch (error) {
    next(error);
  }
});

router.put("/:id/complete", auth, async (req, res, next) => {
  try {
    const orders = await readCollection("orders.json", []);
    const index = orders.findIndex((o) => o.id === req.params.id && o.userId === req.user.id);

    if (index === -1) {
      return res.status(404).json({ message: "Заказ не найден" });
    }

    const current = orders[index].status;
    if (!["готово к выдаче", "готов к выдаче"].includes(current)) {
      return res.status(400).json({ message: "Заказ еще не готов к получению" });
    }

    orders[index].status = "завершен";
    await writeCollection("orders.json", orders);

    return res.json({ order: orders[index] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
