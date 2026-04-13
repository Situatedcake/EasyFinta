const express = require("express");
const { readCollection } = require("../utils/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const { search = "" } = req.query;
    const products = await readCollection("products.json", []);
    const q = String(search).trim().toLowerCase();

    const filtered = q
      ? products.filter((p) => {
          const haystack = `${p.title} ${p.description} ${p.category}`.toLowerCase();
          return haystack.includes(q);
        })
      : products;

    res.json({ products: filtered });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const products = await readCollection("products.json", []);
    const product = products.find((p) => p.id === req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

