import cors from "cors";
import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3001;
const dataDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), "data");
const dataFile = path.join(dataDirectory, "products.json");

app.use(cors());
app.use(express.json());

async function readProducts() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(dataFile, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function saveProducts(products) {
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(products, null, 2)}\n`, "utf8");
}

function validateProduct(body) {
  const { sku, name, category, quantity, price, location = "" } = body ?? {};
  const parsedQuantity = Number(quantity);
  const parsedPrice = Number(price);

  if (!sku?.trim() || !name?.trim() || !category?.trim()) {
    return { error: "กรุณากรอกรหัสสินค้า ชื่อสินค้า และหมวดหมู่" };
  }
  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) {
    return { error: "จำนวนสินค้าต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป" };
  }
  if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
    return { error: "ราคาต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป" };
  }

  return {
    product: {
      sku: sku.trim(),
      name: name.trim(),
      category: category.trim(),
      quantity: parsedQuantity,
      price: parsedPrice,
      location: String(location).trim()
    }
  };
}

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/products", async (request, response, next) => {
  try {
    const products = await readProducts();
    const search = String(request.query.search ?? "").trim().toLocaleLowerCase();
    const category = String(request.query.category ?? "").trim();
    response.json(products.filter((product) => {
      const matchesSearch = !search || [product.sku, product.name, product.category, product.location]
        .some((value) => value.toLocaleLowerCase().includes(search));
      return matchesSearch && (!category || product.category === category);
    }));
  } catch (error) {
    next(error);
  }
});

app.post("/api/products", async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    if (products.some((product) => product.sku.toLocaleLowerCase() === result.product.sku.toLocaleLowerCase())) {
      return response.status(409).json({ error: "รหัสสินค้านี้มีอยู่แล้ว" });
    }

    const product = { id: randomUUID(), ...result.product, updatedAt: new Date().toISOString() };
    products.unshift(product);
    await saveProducts(products);
    response.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

app.put("/api/products/:id", async (request, response, next) => {
  try {
    const result = validateProduct(request.body);
    if (result.error) return response.status(400).json({ error: result.error });

    const products = await readProducts();
    const index = products.findIndex((product) => product.id === request.params.id);
    if (index === -1) return response.status(404).json({ error: "ไม่พบสินค้า" });
    if (products.some((product) => product.id !== request.params.id
      && product.sku.toLocaleLowerCase() === result.product.sku.toLocaleLowerCase())) {
      return response.status(409).json({ error: "รหัสสินค้านี้มีอยู่แล้ว" });
    }

    products[index] = { ...products[index], ...result.product, updatedAt: new Date().toISOString() };
    await saveProducts(products);
    response.json(products[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/products/:id", async (request, response, next) => {
  try {
    const products = await readProducts();
    const remaining = products.filter((product) => product.id !== request.params.id);
    if (remaining.length === products.length) return response.status(404).json({ error: "ไม่พบสินค้า" });
    await saveProducts(remaining);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" });
});

app.listen(port, () => {
  console.log(`Inventory API running at http://localhost:${port}`);
});
