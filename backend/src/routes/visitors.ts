import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const visitorSchema = z.object({
  date: z.string().transform((val) => new Date(val)),
  name: z.string().min(1, "Visitor name is required"),
  address: z.string().optional().nullable(),
  mobile: z.string().min(10, "Mobile number is required"),
  persons: z.number().int().positive("Number of persons must be at least 1"),
  timeIn: z.string().min(1, "Time in is required"),
  timeOut: z.string().optional().nullable(),
  meet: z.string().min(1, "Person to meet is required"),
  purpose: z.string().min(1, "Purpose of visit is required"),
  remarks: z.string().optional().nullable(),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN", "STAFF"]));

// GET /api/visitors
router.get("/", async (req, res) => {
  try {
    const search = String(req.query.search || "");
    const dateStr = String(req.query.date || "");
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
        { meet: { contains: search, mode: "insensitive" } },
        { purpose: { contains: search, mode: "insensitive" } },
      ];
    }

    if (dateStr) {
      const parsedDate = new Date(dateStr);
      // Get beginning and end of the day
      const startOfDay = new Date(parsedDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(parsedDate.setHours(23, 59, 59, 999));
      where.date = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const total = await prisma.visitor.count({ where });
    const visitors = await prisma.visitor.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: "desc" },
    });

    // Format dates for UI
    const formatted = visitors.map((v) => ({
      ...v,
      date: v.date.toISOString().split("T")[0],
    }));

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
    res.status(500).json({ message: "Error fetching visitor logs" });
  }
});

// GET /api/visitors/:id
router.get("/:id", async (req, res) => {
  try {
    const visitor = await prisma.visitor.findUnique({
      where: { id: req.params.id },
    });

    if (!visitor) {
      return res.status(404).json({ message: "Visitor record not found" });
    }

    res.json({
      ...visitor,
      date: visitor.date.toISOString().split("T")[0],
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching visitor details" });
  }
});

// POST /api/visitors
router.post("/", async (req, res) => {
  try {
    const parsed = visitorSchema.parse(req.body);

    const visitor = await prisma.visitor.create({
      data: parsed,
    });

    res.status(201).json({
      ...visitor,
      date: visitor.date.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error saving visitor record" });
  }
});

// PUT /api/visitors/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = visitorSchema.parse(req.body);

    const exists = await prisma.visitor.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Visitor record not found" });
    }

    const updated = await prisma.visitor.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json({
      ...updated,
      date: updated.date.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating visitor record" });
  }
});

// DELETE /api/visitors/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.visitor.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Visitor record not found" });
    }

    await prisma.visitor.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Visitor record deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting visitor record" });
  }
});

export default router;
