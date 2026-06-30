import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const inventoryItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1, "Category is required"),
  unit: z.string().min(1, "Unit is required"),
  currentStock: z.number().nonnegative("Initial stock must be 0 or more").default(0),
  minimumStock: z.number().nonnegative("Minimum stock must be 0 or more").default(0),
  storageLocation: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const stockInSchema = z.object({
  quantity: z.number().positive("Stock-in quantity must be greater than 0"),
  remarks: z.string().optional().nullable(),
  date: z.string().optional().transform((val) => (val ? new Date(val) : new Date())),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN", "STAFF"]));

// GET /api/inventory
router.get("/", async (req, res) => {
  try {
    const search = String(req.query.search || "");
    const category = String(req.query.category || "");
    const lowStock = req.query.lowStock === "true";

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    if (category && category !== "All Categories") {
      where.category = { equals: category, mode: "insensitive" };
    }

    const total = await prisma.inventory.count({ where });
    let items = await prisma.inventory.findMany({
      where,
      orderBy: { name: "asc" },
    });

    // Client-side / server-side filter for low stock
    if (lowStock) {
      items = items.filter((item) => item.currentStock <= item.minimumStock);
    }

    // Apply pagination manually if filtered
    const paginatedItems = lowStock
      ? items.slice(skip, skip + limit)
      : await prisma.inventory.findMany({
          where,
          skip,
          take: limit,
          orderBy: { name: "asc" },
        });

    const finalTotal = lowStock ? items.length : total;

    res.json({
      data: paginatedItems,
      pagination: {
        total: finalTotal,
        page,
        limit,
        pages: Math.ceil(finalTotal / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching inventory items" });
  }
});

// POST /api/inventory
router.post("/", async (req, res) => {
  try {
    const parsed = inventoryItemSchema.parse(req.body);
    const user = req.user!;

    // Check duplicate name
    const exists = await prisma.inventory.findFirst({
      where: { name: { equals: parsed.name, mode: "insensitive" } },
    });

    if (exists) {
      return res.status(400).json({ message: `Item with name '${parsed.name}' already exists.` });
    }

    const newItem = await prisma.$transaction(async (tx) => {
      // Create inventory item
      const item = await tx.inventory.create({
        data: parsed,
      });

      // If initial stock is greater than 0, create an audit transaction log
      if (parsed.currentStock > 0) {
        await tx.inventoryTransaction.create({
          data: {
            inventoryId: item.id,
            user: user.username,
            quantity: parsed.currentStock,
            action: "Manual Stock In",
            remarks: "Initial stock during item creation",
          },
        });
      }

      return item;
    });

    res.status(201).json(newItem);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error("Inventory create error:", error);
    res.status(500).json({ message: "Error creating inventory item" });
  }
});

// PUT /api/inventory/:id
router.put("/:id", async (req, res) => {
  try {
    const editSchema = inventoryItemSchema.partial();
    const parsed = editSchema.parse(req.body);

    const exists = await prisma.inventory.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    // Update
    const updated = await prisma.inventory.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating inventory item" });
  }
});

// POST /api/inventory/:id/stock-in
router.post("/:id/stock-in", async (req, res) => {
  try {
    const parsed = stockInSchema.parse(req.body);
    const user = req.user!;

    const item = await prisma.inventory.findUnique({
      where: { id: req.params.id },
    });

    if (!item) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    const updatedItem = await prisma.$transaction(async (tx) => {
      // 1. Increment stock
      const updated = await tx.inventory.update({
        where: { id: req.params.id },
        data: {
          currentStock: {
            increment: parsed.quantity,
          },
        },
      });

      // 2. Log transaction
      await tx.inventoryTransaction.create({
        data: {
          inventoryId: item.id,
          user: user.username,
          date: parsed.date,
          quantity: parsed.quantity,
          action: "Manual Stock In",
          remarks: parsed.remarks || "Manual stock adjustment",
        },
      });

      return updated;
    });

    res.json(updatedItem);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating stock" });
  }
});

// GET /api/inventory/:id/transactions
router.get("/:id/transactions", async (req, res) => {
  try {
    const transactions = await prisma.inventoryTransaction.findMany({
      where: { inventoryId: req.params.id },
      orderBy: { date: "desc" },
    });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: "Error fetching transaction logs" });
  }
});

// DELETE /api/inventory/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.inventory.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    await prisma.inventory.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Inventory item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting inventory item" });
  }
});

export default router;
