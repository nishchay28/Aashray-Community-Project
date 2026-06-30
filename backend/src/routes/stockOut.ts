import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const stockOutSchema = z.object({
  inventoryId: z.string().min(1, "Inventory item is required"),
  quantity: z.number().positive("Quantity must be greater than 0"),
  date: z.string().transform((val) => new Date(val)),
  purpose: z.string().min(1, "Purpose of visit is required"),
  approvedBy: z.string().min(1, "Approval name is required"),
  remarks: z.string().optional().nullable(),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN", "STAFF"]));

// GET /api/stock-out
// Returns all inventory transactions that are of type "Stock Out"
router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where = {
      action: "Stock Out",
    };

    const total = await prisma.inventoryTransaction.count({ where });
    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      skip,
      take: limit,
      include: {
        inventory: true,
      },
      orderBy: { date: "desc" },
    });

    // Parse purpose, approvedBy from remarks to fit the UI
    const formatted = transactions.map((t) => {
      let purpose = "Kitchen issue";
      let approvedBy = "Administrator";
      let remarksClean = t.remarks || "";

      if (t.remarks && t.remarks.includes("Purpose:")) {
        const matches = t.remarks.match(/Purpose:\s*(.*?)\.\s*Approved by:\s*(.*?)\.\s*Remarks:\s*(.*)/);
        if (matches) {
          purpose = matches[1];
          approvedBy = matches[2];
          remarksClean = matches[3] === "None" ? "" : matches[3];
        }
      }

      return {
        id: t.id,
        date: t.date.toISOString().split("T")[0],
        inventoryId: t.inventoryId,
        itemName: t.inventory.name,
        category: t.inventory.category,
        quantity: Math.abs(t.quantity), // Return positive for UI
        unit: t.inventory.unit,
        purpose,
        approvedBy,
        remarks: remarksClean,
        user: t.user,
      };
    });

    res.json({
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching stock-out logs" });
  }
});

// POST /api/stock-out
router.post("/", async (req, res) => {
  try {
    const parsed = stockOutSchema.parse(req.body);
    const user = req.user!;

    // Perform database transaction
    const transaction = await prisma.$transaction(async (tx) => {
      // 1. Fetch item and lock it or check stock
      const item = await tx.inventory.findUnique({
        where: { id: parsed.inventoryId },
      });

      if (!item) {
        throw new Error("ITEM_NOT_FOUND");
      }

      // 2. Prevent negative stock
      if (item.currentStock < parsed.quantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      // 3. Decrement stock
      const updatedItem = await tx.inventory.update({
        where: { id: parsed.inventoryId },
        data: {
          currentStock: {
            decrement: parsed.quantity,
          },
        },
      });

      // Format remarks to store metadata
      const formattedRemarks = `Purpose: ${parsed.purpose}. Approved by: ${parsed.approvedBy}. Remarks: ${parsed.remarks || "None"}`;

      // 4. Log transaction with negative quantity
      const auditLog = await tx.inventoryTransaction.create({
        data: {
          inventoryId: parsed.inventoryId,
          user: user.username,
          date: parsed.date,
          quantity: -parsed.quantity, // Negative for stock out
          action: "Stock Out",
          remarks: formattedRemarks,
        },
      });

      return { updatedItem, auditLog };
    });

    res.status(201).json({
      message: "Stock issued successfully",
      item: transaction.updatedItem,
      transaction: transaction.auditLog,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }

    if (error.message === "ITEM_NOT_FOUND") {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    if (error.message === "INSUFFICIENT_STOCK") {
      return res.status(400).json({
        message: "Insufficient stock. Ration issue would result in negative stock.",
      });
    }

    console.error("Stock out error:", error);
    res.status(500).json({ message: "Server error during ration issue" });
  }
});

export default router;
