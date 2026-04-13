const path = require("path");
const fs = require("fs/promises");
const express = require("express");
const multer = require("multer");
const sharp = require("sharp");

const { auth, adminOnly } = require("../middleware/auth");
const { readCollection, writeCollection, createId } = require("../utils/db");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 8, fileSize: 4 * 1024 * 1024 }
});

async function saveCompressedImages(files) {
  if (!files?.length) return [];

  const uploadDir = path.join(__dirname, "..", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const saved = [];
  for (const file of files.slice(0, 8)) {
    const name = `${Date.now()}_${Math.floor(Math.random() * 10000)}.webp`;
    const fullPath = path.join(uploadDir, name);

    // Простое сжатие для учебного проекта.
    await sharp(file.buffer).resize(1400, 1400, { fit: "inside" }).webp({ quality: 80 }).toFile(fullPath);
    saved.push(`/uploads/${name}`);
  }

  return saved;
}

router.get("/users", auth, adminOnly, async (_req, res, next) => {
  try {
    const users = await readCollection("users.json", []);
    const safeUsers = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      isAdmin: !!u.isAdmin,
      createdAt: u.createdAt
    }));
    res.json({ users: safeUsers });
  } catch (error) {
    next(error);
  }
});

router.get("/orders", auth, adminOnly, async (_req, res, next) => {
  try {
    const orders = await readCollection("orders.json", []);
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.put("/orders/:id/status", auth, adminOnly, async (req, res, next) => {
  try {
    const { status } = req.body;
    const map = {
      "создано": "создано",
      "в сборке": "в сборке",
      "в пути": "в пути",
      "готово к выдаче": "готов к выдаче",
      "готов к выдаче": "готов к выдаче",
      "завершен": "завершен",
      new: "создано",
      processing: "в сборке",
      in_transit: "в пути",
      done: "готов к выдаче",
      completed: "завершен",
      created: "создано",
      assembling: "в сборке",
      ready_for_pickup: "готов к выдаче"
    };

    const normalized = map[status];
    if (!normalized) {
      return res.status(400).json({ message: "Некорректный статус заказа" });
    }

    const orders = await readCollection("orders.json", []);
    const index = orders.findIndex((o) => o.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ message: "Заказ не найден" });
    }

    orders[index].status = normalized;
    await writeCollection("orders.json", orders);

    return res.json({ order: orders[index] });
  } catch (error) {
    return next(error);
  }
});

router.post("/products", auth, adminOnly, upload.array("images", 8), async (req, res, next) => {
  try {
    const { title, description, price, oldPrice, category } = req.body;
    if (!title || !description || !price || !category) {
      return res.status(400).json({ message: "Заполните обязательные поля товара" });
    }

    const normalizedPrice = Number(price);
    const normalizedOldPrice = oldPrice ? Number(oldPrice) : null;
    if (Number.isNaN(normalizedPrice) || normalizedPrice <= 0) {
      return res.status(400).json({ message: "Цена должна быть больше 0" });
    }
    if (normalizedOldPrice !== null && (Number.isNaN(normalizedOldPrice) || normalizedOldPrice <= normalizedPrice)) {
      return res.status(400).json({ message: "Старая цена должна быть больше текущей" });
    }

    const imagePaths = await saveCompressedImages(req.files || []);
    const products = await readCollection("products.json", []);

    const product = {
      id: createId("product"),
      title: String(title).trim(),
      description: String(description).trim(),
      price: normalizedPrice,
      oldPrice: normalizedOldPrice,
      category: String(category).trim(),
      images: imagePaths,
      createdAt: new Date().toISOString()
    };

    products.push(product);
    await writeCollection("products.json", products);

    return res.status(201).json({ product });
  } catch (error) {
    return next(error);
  }
});

router.put("/products/:id", auth, adminOnly, upload.array("images", 8), async (req, res, next) => {
  try {
    const products = await readCollection("products.json", []);
    const index = products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    const current = products[index];
    const nextPrice = req.body.price ? Number(req.body.price) : current.price;
    const nextOldPrice =
      req.body.oldPrice === undefined
        ? current.oldPrice ?? null
        : req.body.oldPrice === ""
          ? null
          : Number(req.body.oldPrice);

    if (Number.isNaN(nextPrice) || nextPrice <= 0) {
      return res.status(400).json({ message: "Цена должна быть больше 0" });
    }
    if (nextOldPrice !== null && (Number.isNaN(nextOldPrice) || nextOldPrice <= nextPrice)) {
      return res.status(400).json({ message: "Старая цена должна быть больше текущей" });
    }

    const currentImages = current.images || [];
    let keepImages = currentImages;
    if (req.body.keepImages !== undefined) {
      try {
        const parsed = typeof req.body.keepImages === "string" ? JSON.parse(req.body.keepImages) : req.body.keepImages;
        keepImages = Array.isArray(parsed) ? parsed : [];
      } catch {
        keepImages = [];
      }
    }

    // Сохраняем только те старые пути, которые реально принадлежат текущему товару.
    keepImages = keepImages.filter((img) => currentImages.includes(img));

    let newImages = [];
    if (req.files?.length) {
      newImages = await saveCompressedImages(req.files);
    }

    const images = [...keepImages, ...newImages].slice(0, 8);

    products[index] = {
      ...current,
      title: req.body.title ? String(req.body.title).trim() : current.title,
      description: req.body.description ? String(req.body.description).trim() : current.description,
      category: req.body.category ? String(req.body.category).trim() : current.category,
      price: nextPrice,
      oldPrice: nextOldPrice,
      images
    };

    await writeCollection("products.json", products);
    return res.json({ product: products[index] });
  } catch (error) {
    return next(error);
  }
});

router.delete("/products/:id", auth, adminOnly, async (req, res, next) => {
  try {
    const products = await readCollection("products.json", []);
    const index = products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ message: "Товар не найден" });
    }

    const [removed] = products.splice(index, 1);
    await writeCollection("products.json", products);
    return res.json({ product: removed });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
