const fs = require("fs/promises");
const path = require("path");

const dbDir = path.join(__dirname, "..", "..", "db");

async function ensureFile(fileName, fallbackValue) {
  const fullPath = path.join(dbDir, fileName);
  try {
    await fs.access(fullPath);
  } catch {
    await fs.writeFile(fullPath, JSON.stringify(fallbackValue, null, 2), "utf-8");
  }
}

async function readCollection(fileName, fallbackValue = []) {
  await ensureFile(fileName, fallbackValue);
  const fullPath = path.join(dbDir, fileName);
  const raw = await fs.readFile(fullPath, "utf-8");

  try {
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

async function writeCollection(fileName, data) {
  const fullPath = path.join(dbDir, fileName);
  await fs.writeFile(fullPath, JSON.stringify(data, null, 2), "utf-8");
}

function createId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

module.exports = {
  readCollection,
  writeCollection,
  createId
};

