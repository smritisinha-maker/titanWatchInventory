import { Router } from "express";
import { db, storesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateStoreBody, GetStoreParams, UpdateStoreBody, UpdateStoreParams, DeleteStoreParams } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/stores", requireAuth, async (req, res): Promise<void> => {
  const stores = await db.select({
    id: storesTable.id,
    name: storesTable.name,
    location: storesTable.location,
    address: storesTable.address,
    contactNumber: storesTable.contactNumber,
    managerId: storesTable.managerId,
    managerName: usersTable.name,
    createdAt: storesTable.createdAt,
  })
  .from(storesTable)
  .leftJoin(usersTable, eq(storesTable.managerId, usersTable.id))
  .orderBy(storesTable.createdAt);

  res.json(stores.map(s => ({ ...s, managerName: s.managerName ?? null })));
});

router.post("/stores", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateStoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [store] = await db.insert(storesTable).values({
    name: parsed.data.name,
    location: parsed.data.location,
    address: parsed.data.address,
    contactNumber: parsed.data.contactNumber,
    managerId: parsed.data.managerId ?? null,
  }).returning();

  let managerName: string | null = null;
  if (store.managerId) {
    const [mgr] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, store.managerId));
    managerName = mgr?.name ?? null;
  }

  res.status(201).json({ ...store, managerName });
});

router.get("/stores/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetStoreParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [store] = await db.select({
    id: storesTable.id,
    name: storesTable.name,
    location: storesTable.location,
    address: storesTable.address,
    contactNumber: storesTable.contactNumber,
    managerId: storesTable.managerId,
    managerName: usersTable.name,
    createdAt: storesTable.createdAt,
  })
  .from(storesTable)
  .leftJoin(usersTable, eq(storesTable.managerId, usersTable.id))
  .where(eq(storesTable.id, params.data.id));

  if (!store) {
    res.status(404).json({ error: "Store not found" });
    return;
  }

  res.json({ ...store, managerName: store.managerName ?? null });
});

router.patch("/stores/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateStoreParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateStoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [store] = await db.update(storesTable).set(parsed.data).where(eq(storesTable.id, params.data.id)).returning();

  if (!store) {
    res.status(404).json({ error: "Store not found" });
    return;
  }

  let managerName: string | null = null;
  if (store.managerId) {
    const [mgr] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, store.managerId));
    managerName = mgr?.name ?? null;
  }

  res.json({ ...store, managerName });
});

router.delete("/stores/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteStoreParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [store] = await db.delete(storesTable).where(eq(storesTable.id, params.data.id)).returning();

  if (!store) {
    res.status(404).json({ error: "Store not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
