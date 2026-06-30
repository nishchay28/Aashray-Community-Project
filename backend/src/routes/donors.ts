import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

// Zod schemas for validation
const donorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  panCard: z.string().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN Card number").optional().nullable().or(z.literal("")),
  mobile: z.string().min(10, "Mobile number must be at least 10 digits"),
  alternateNumber: z.string().optional().nullable(),
  email: z.string().email("Invalid email address").optional().nullable().or(z.literal("")),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  dob: z.string().optional().nullable().transform(val => val ? new Date(val) : null),
  anniversaryDate: z.string().optional().nullable().transform(val => val ? new Date(val) : null),
  notes: z.string().optional().nullable(),
});

// Apply auth middlewares for all donor routes
router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/donors
router.get("/", async (req, res) => {
  try {
    const search = String(req.query.search || "");
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
      ];
    }

    const total = await prisma.donor.count({ where });
    const donors = await prisma.donor.findMany({
      where,
      skip,
      take: limit,
      include: {
        donations: {
          select: {
            amount: true,
            date: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Format totals
    const formatted = donors.map((d) => {
      const totalAmount = d.donations.reduce((sum, item) => sum + item.amount, 0);
      const sortedDates = d.donations
        .map((x) => x.date)
        .sort((a, b) => b.getTime() - a.getTime());
      const lastDonation = sortedDates.length > 0 ? sortedDates[0].toISOString().split("T")[0] : "Not recorded";

      return {
        id: d.id,
        name: d.name,
        panCard: d.panCard,
        mobile: d.mobile,
        alternateNumber: d.alternateNumber,
        email: d.email,
        address: d.address,
        city: d.city,
        state: d.state,
        dob: d.dob ? d.dob.toISOString().split("T")[0] : null,
        anniversaryDate: d.anniversaryDate ? d.anniversaryDate.toISOString().split("T")[0] : null,
        notes: d.notes,
        totalDonations: totalAmount,
        lastDonation,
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
    res.status(500).json({ message: "Error fetching donors" });
  }
});

// GET /api/donors/:id
router.get("/:id", async (req, res) => {
  try {
    const donor = await prisma.donor.findUnique({
      where: { id: req.params.id },
      include: {
        donations: {
          orderBy: { date: "desc" },
        },
      },
    });

    if (!donor) {
      return res.status(404).json({ message: "Donor not found" });
    }

    const totalDonations = donor.donations.reduce((sum, item) => sum + item.amount, 0);

    res.json({
      ...donor,
      totalDonations,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching donor details" });
  }
});

// POST /api/donors
router.post("/", async (req, res) => {
  try {
    const parsed = donorSchema.parse(req.body);

    // Generate unique donor ID (DNR-XXXX)
    const count = await prisma.donor.count();
    const id = `DNR-${1001 + count}`;

    const newDonor = await prisma.donor.create({
      data: {
        id,
        ...parsed,
      },
    });

    res.status(201).json(newDonor);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error creating donor" });
  }
});

// PUT /api/donors/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = donorSchema.parse(req.body);

    const exists = await prisma.donor.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Donor not found" });
    }

    const updated = await prisma.donor.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating donor" });
  }
});

// DELETE /api/donors/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.donor.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Donor not found" });
    }

    await prisma.donor.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Donor deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting donor" });
  }
});

export default router;
