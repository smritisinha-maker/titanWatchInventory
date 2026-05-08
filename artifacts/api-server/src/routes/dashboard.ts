import { Router } from "express";
import { db, productsTable, storesTable, inventoryTable, inventoryHistoryTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const [products, stores, inventory, users] = await Promise.all([
    db.select().from(productsTable),
    db.select().from(storesTable),
    db.select().from(inventoryTable),
    db.select().from(usersTable),
  ]);

  const totalInventoryCount = inventory.reduce((sum, inv) => sum + inv.quantity, 0);
  const lowStockProducts = new Set(inventory.filter(inv => inv.quantity > 0 && inv.quantity <= inv.lowStockThreshold).map(inv => inv.productId)).size;
  const outOfStockProducts = new Set(inventory.filter(inv => inv.quantity === 0).map(inv => inv.productId)).size;

  res.json({
    totalProducts: products.length,
    totalInventoryCount,
    lowStockProducts,
    outOfStockProducts,
    totalStores: stores.length,
    totalUsers: users.length,
  });
});

router.get("/dashboard/store-inventory", requireAuth, async (req, res): Promise<void> => {
  const stores = await db.select().from(storesTable);
  const inventory = await db.select().from(inventoryTable);

  const result = stores.map(store => {
    const storeInv = inventory.filter(inv => inv.storeId === store.id);
    const totalItems = storeInv.length;
    const totalQuantity = storeInv.reduce((sum, inv) => sum + inv.quantity, 0);
    const lowStockCount = storeInv.filter(inv => inv.quantity > 0 && inv.quantity <= inv.lowStockThreshold).length;
    const outOfStockCount = storeInv.filter(inv => inv.quantity === 0).length;

    return {
      storeId: store.id,
      storeName: store.name,
      location: store.location,
      totalItems,
      totalQuantity,
      lowStockCount,
      outOfStockCount,
    };
  });

  res.json(result);
});

router.get("/dashboard/recent-activity", requireAuth, async (req, res): Promise<void> => {
  const query = GetRecentActivityQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { limit = 10 } = query.data;

  const history = await db.select().from(inventoryHistoryTable)
    .orderBy(inventoryHistoryTable.createdAt)
    .limit(limit);

  const results = await Promise.all(
    history.map(async (h) => {
      const [product] = await db.select({ name: productsTable.name }).from(productsTable).where(eq(productsTable.id, h.productId));
      const [store] = await db.select({ name: storesTable.name }).from(storesTable).where(eq(storesTable.id, h.storeId));
      const performer = h.performedByUserId
        ? await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, h.performedByUserId)).then(r => r[0])
        : null;

      return {
        id: h.id,
        storeId: h.storeId,
        storeName: store?.name ?? "",
        productId: h.productId,
        productName: product?.name ?? "",
        action: h.action,
        quantityBefore: h.quantityBefore,
        quantityAfter: h.quantityAfter,
        quantityChanged: h.quantityChanged,
        performedByUserId: h.performedByUserId,
        performedByName: performer?.name ?? null,
        notes: h.notes,
        createdAt: h.createdAt,
      };
    })
  );

  res.json(results);
});

router.get("/dashboard/category-breakdown", requireAuth, async (req, res): Promise<void> => {
  const products = await db.select().from(productsTable);
  const inventory = await db.select().from(inventoryTable);

  const categories = new Map<string, { productCount: number; productIds: Set<number> }>();

  for (const product of products) {
    if (!categories.has(product.category)) {
      categories.set(product.category, { productCount: 0, productIds: new Set() });
    }
    const cat = categories.get(product.category)!;
    cat.productCount++;
    cat.productIds.add(product.id);
  }

  const result = Array.from(categories.entries()).map(([category, { productCount, productIds }]) => {
    const totalQuantity = inventory
      .filter(inv => productIds.has(inv.productId))
      .reduce((sum, inv) => sum + inv.quantity, 0);

    return { category, productCount, totalQuantity };
  });

  res.json(result);
});

export default router;
