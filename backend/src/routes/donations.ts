import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";
import { whatsappService } from "../services/whatsapp.service";

const router = Router();

const donationItemSchema = z.object({
  itemName: z.string().min(1, "Item name is required"),
  quantity: z.number().positive("Quantity must be greater than 0"),
  unit: z.string().min(1, "Unit is required"),
});

const createDonationSchema = z.object({
  receipt: z.string().optional(),
  donorId: z.string().min(1, "Donor ID is required"),
  date: z.string().transform((val) => new Date(val)),
  type: z.string().min(1, "Donation Type is required"),
  amount: z.number().min(0, "Amount must be positive"),
  notes: z.string().optional().nullable(),
  panCard: z.string().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN Card format").optional().nullable().or(z.literal("")),
  items: z.array(donationItemSchema).optional().default([]),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/donations
router.get("/", async (req, res) => {
  try {
    const search = String(req.query.search || "");
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { receipt: { contains: search, mode: "insensitive" } },
        { donor: { name: { contains: search, mode: "insensitive" } } },
        { type: { contains: search, mode: "insensitive" } },
      ];
    }

    const total = await prisma.donation.count({ where });
    const donations = await prisma.donation.findMany({
      where,
      skip,
      take: limit,
      include: {
        donor: true,
        items: true,
      },
      orderBy: { date: "desc" },
    });

    res.json({
      data: donations,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching donations" });
  }
});

// POST /api/donations
router.post("/", async (req, res) => {
  try {
    const parsed = createDonationSchema.parse(req.body);
    const user = req.user!;

    // Find donor
    const donor = await prisma.donor.findUnique({
      where: { id: parsed.donorId },
    });

    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    // 1. PAN Validation check (PAN required if Donation Amount >= 10,000)
    const existingPan = donor.panCard;
    const incomingPan = parsed.panCard;

    if (parsed.amount >= 10000) {
      if (!existingPan && !incomingPan) {
        return res.status(400).json({
          message: "PAN Card number is required for donations of ₹10,000 or more.",
          field: "panCard",
        });
      }

      // Update donor's PAN card in DB if it was provided now but wasn't there
      if (incomingPan && incomingPan !== existingPan) {
        await prisma.donor.update({
          where: { id: parsed.donorId },
          data: { panCard: incomingPan },
        });
      }
    }

    // Generate receipt number if not provided
    let receiptNumber = parsed.receipt;
    if (!receiptNumber) {
      const count = await prisma.donation.count();
      receiptNumber = `ACH-2026-${count + 16}`;
    }

    // Use Prisma transaction to ensure atomicity
    const donation = await prisma.$transaction(async (tx) => {
      // Create donation
      const d = await tx.donation.create({
        data: {
          id: receiptNumber,
          receipt: receiptNumber,
          donorId: parsed.donorId,
          date: parsed.date,
          type: parsed.type,
          amount: parsed.amount,
          notes: parsed.notes,
          items: {
            create: parsed.items.map((i) => ({
              itemName: i.itemName,
              quantity: i.quantity,
              unit: i.unit,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // 2. Automatic Inventory Update for Grocery or Furniture
      if (parsed.type === "Grocery" || parsed.type === "Furniture") {
        for (const item of parsed.items) {
          const itemKey = item.itemName.trim();

          // Find existing item case-insensitively
          let inventoryItem = await tx.inventory.findFirst({
            where: {
              name: {
                equals: itemKey,
                mode: "insensitive",
              },
            },
          });

          if (inventoryItem) {
            // Update stock
            inventoryItem = await tx.inventory.update({
              where: { id: inventoryItem.id },
              data: {
                currentStock: {
                  increment: item.quantity,
                },
              },
            });
          } else {
            // Create item if it doesn't exist
            inventoryItem = await tx.inventory.create({
              data: {
                name: itemKey,
                category: parsed.type,
                unit: item.unit,
                currentStock: item.quantity,
                minimumStock: 0,
                notes: `Automatically created from Donation ${receiptNumber}`,
              },
            });
          }

          // Create inventory transaction (Audit log)
          await tx.inventoryTransaction.create({
            data: {
              inventoryId: inventoryItem.id,
              user: user.username,
              date: parsed.date,
              quantity: item.quantity,
              action: "Donation Stock In",
              remarks: `Donation Receipt: ${receiptNumber}`,
            },
          });
        }
      }

      return d;
    });

    // 3. Trigger Whatsapp Thank You message asynchronously
    // Retrieve donor contact details
    whatsappService.sendThankYouMessage(donor.id, donor.name, donor.mobile, parsed.amount)
      .catch(err => console.error("Error triggering WhatsApp:", err));

    res.status(201).json(donation);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error("Donation creation error:", error);
    res.status(500).json({ message: "Error saving donation details" });
  }
});

// DELETE /api/donations/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.donation.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Donation not found" });
    }

    await prisma.donation.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Donation record deleted" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting donation" });
  }
});

export default router;
