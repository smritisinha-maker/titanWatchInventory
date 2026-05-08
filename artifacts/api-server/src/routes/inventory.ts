import { Router } from "express";
import { db, inventoryTable, inventoryHistoryTable, productsTable, storesTable, usersTable } from "@workspace/db";
import { eq, and, lte, SQL } from "drizzle-orm";
import {
  ListInventoryQueryParams,
  AddStockBody,
  UpdateStockBody,
  UpdateStockParams,
  TransferStockBody,
  ListInventoryHistoryQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import type { JwtPayload } from "../lib/auth";
import type { Request } from "express";

const router = Router();

async function buildInventoryItem(inv: typeof inventoryTable.$inferSelect) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, inv.productId));
  const [store] = await db.select().from(storesTable).where(eq(storesTable.id, inv.storeId));

  return {
    id: inv.id,
    storeId: inv.storeId,
    storeName: store?.name ?? "",
    productId: inv.productId,
    productName: product?.name ?? "",
    productSku: product?.sku ?? "",
    productBrand: product?.brand ?? "",
    productImageUrl: product?.imageUrl ?? null,
    quantity: inv.quantity,
    lowStockThreshold: inv.lowStockThreshold,
    updatedAt: inv.updatedAt,
  };
}

router.get("/inventory", requireAuth, async (req, res): Promise<void> => {
  const query = ListInventoryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { storeId, productId, lowStock } = query.data;
  const conditions: SQL[] = [];

  if (storeId) conditions.push(eq(inventoryTable.storeId, storeId));
  if (productId) conditions.push(eq(inventoryTable.productId, productId));

  const inventoryItems = await db.select().from(inventoryTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(inventoryTable.updatedAt);

  const results = await Promise.all(inventoryItems.map(buildInventoryItem));

  const filtered = lowStock ? results.filter(r => r.quantity <= r.lowStockThreshold) : results;

  res.json(filtered);
});

router.post("/inventory", requireAuth, async (req, res): Promise<void> => {
  const parsed = AddStockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const authReq = req as Request & { user: JwtPayload };
  const { storeId, productId, quantity, lowStockThreshold = 5 } = parsed.data;

  const [existing] = await db.select().from(inventoryTable)
    .where(and(eq(inventoryTable.storeId, storeId), eq(inventoryTable.productId, productId)));

  let inv;
  if (existing) {
    [inv] = await db.update(inventoryTable)
      .set({ quantity: existing.quantity + quantity, lowStockThreshold })
      .where(eq(inventoryTable.id, existing.id))
      .returning();
  } else {
    [inv] = await db.insert(inventoryTable).values({ storeId, productId, quantity, lowStockThreshold }).returning();
  }

  await db.insert(inventoryHistoryTable).values({
    storeId,
    productId,
    action: "add",
    quantityBefore: existing?.quantity ?? 0,
    quantityAfter: inv.quantity,
    quantityChanged: quantity,
    performedByUserId: authReq.user.userId,
    notes: null,
  });

  const item = await buildInventoryItem(inv);
  res.status(201).json(item);
});

router.patch("/inventory/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateStockParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateStockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const authReq = req as Request & { user: JwtPayload };
  const [existing] = await db.select().from(inventoryTable).where(eq(inventoryTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Inventory item not found" });
    return;
  }

  const updateData: Record<string, unknown> = { quantity: parsed.data.quantity };
  if (parsed.data.lowStockThreshold !== undefined) updateData.lowStockThreshold = parsed.data.lowStockThreshold;

  const [inv] = await db.update(inventoryTable).set(updateData).where(eq(inventoryTable.id, params.data.id)).returning();

  await db.insert(inventoryHistoryTable).values({
    storeId: existing.storeId,
    productId: existing.productId,
    action: "update",
    quantityBefore: existing.quantity,
    quantityAfter: inv.quantity,
    quantityChanged: inv.quantity - existing.quantity,
    performedByUserId: authReq.user.userId,
    notes: null,
  });

  const item = await buildInventoryItem(inv);
  res.json(item);
});

router.post("/inventory/transfer", requireAuth, async (req, res): Promise<void> => {
  const parsed = TransferStockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const authReq = req as Request & { user: JwtPayload };
  const { productId, fromStoreId, toStoreId, quantity } = parsed.data;

  const [fromInv] = await db.select().from(inventoryTable)
    .where(and(eq(inventoryTable.storeId, fromStoreId), eq(inventoryTable.productId, productId)));

  if (!fromInv || fromInv.quantity < quantity) {
    res.status(400).json({ error: "Insufficient stock in source store" });
    return;
  }

  const [updatedFrom] = await db.update(inventoryTable)
    .set({ quantity: fromInv.quantity - quantity })
    .where(eq(inventoryTable.id, fromInv.id))
    .returning();

  const [existingTo] = await db.select().from(inventoryTable)
    .where(and(eq(inventoryTable.storeId, toStoreId), eq(inventoryTable.productId, productId)));

  let updatedTo;
  if (existingTo) {
    [updatedTo] = await db.update(inventoryTable)
      .set({ quantity: existingTo.quantity + quantity })
      .where(eq(inventoryTable.id, existingTo.id))
      .returning();
  } else {
    [updatedTo] = await db.insert(inventoryTable)
      .values({ storeId: toStoreId, productId, quantity, lowStockThreshold: fromInv.lowStockThreshold })
      .returning();
  }

  await db.insert(inventoryHistoryTable).values([
    {
      storeId: fromStoreId,
      productId,
      action: "transfer_out",
      quantityBefore: fromInv.quantity,
      quantityAfter: updatedFrom.quantity,
      quantityChanged: -quantity,
      performedByUserId: authReq.user.userId,
      notes: `Transfer to store ${toStoreId}`,
    },
    {
      storeId: toStoreId,
      productId,
      action: "transfer_in",
      quantityBefore: existingTo?.quantity ?? 0,
      quantityAfter: updatedTo.quantity,
      quantityChanged: quantity,
      performedByUserId: authReq.user.userId,
      notes: `Transfer from store ${fromStoreId}`,
    },
  ]);

  const [fromItem, toItem] = await Promise.all([buildInventoryItem(updatedFrom), buildInventoryItem(updatedTo)]);

  res.json({ fromInventory: fromItem, toInventory: toItem });
});

router.get("/inventory/history", requireAuth, async (req, res): Promise<void> => {
  const query = ListInventoryHistoryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { storeId, productId, limit = 50 } = query.data;
  const conditions: SQL[] = [];

  if (storeId) conditions.push(eq(inventoryHistoryTable.storeId, storeId));
  if (productId) conditions.push(eq(inventoryHistoryTable.productId, productId));

  const history = await db.select().from(inventoryHistoryTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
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

export default router;
