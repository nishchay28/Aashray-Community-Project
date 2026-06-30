import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const childSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Child name is required"),
  gender: z.string().min(1, "Gender is required"),
  dob: z.string().transform((val) => new Date(val)),
  admissionDate: z.string().transform((val) => new Date(val)),
  guardianName: z.string().optional().nullable(),
  guardianContact: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  status: z.string().min(1, "Status is required"),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/children
router.get("/", async (req, res) => {
  try {
    const search = String(req.query.search || "");
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Number(req.query.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { id: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
        { status: { contains: search, mode: "insensitive" } },
      ];
    }

    const total = await prisma.child.count({ where });
    const children = await prisma.child.findMany({
      where,
      skip,
      take: limit,
      include: {
        medicalRecords: {
          select: { id: true, date: true, diagnosis: true },
          orderBy: { date: "desc" },
          take: 1, // Get most recent medical history
        },
      },
      orderBy: { id: "asc" },
    });

    // Format dates for response
    const formatted = children.map((c) => ({
      ...c,
      dob: c.dob.toISOString().split("T")[0],
      admissionDate: c.admissionDate.toISOString().split("T")[0],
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
    res.status(500).json({ message: "Error fetching children profiles" });
  }
});

// GET /api/children/:id
router.get("/:id", async (req, res) => {
  try {
    const child = await prisma.child.findUnique({
      where: { id: req.params.id },
      include: {
        medicalRecords: {
          orderBy: { date: "desc" },
        },
        caseStudies: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!child) {
      return res.status(404).json({ message: "Child not found" });
    }

    res.json({
      ...child,
      dob: child.dob.toISOString().split("T")[0],
      admissionDate: child.admissionDate.toISOString().split("T")[0],
      medicalRecords: child.medicalRecords.map((m) => ({
        ...m,
        date: m.date.toISOString().split("T")[0],
        followUpDate: m.followUpDate ? m.followUpDate.toISOString().split("T")[0] : null,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching child profile details" });
  }
});

// POST /api/children
router.post("/", async (req, res) => {
  try {
    const parsed = childSchema.parse(req.body);

    let childId = parsed.id;
    if (!childId) {
      // Generate CH-XXX
      const count = await prisma.child.count();
      childId = `CH-${String(count + 1).padStart(3, "0")}`;
    }

    // Check duplicate ID
    const exists = await prisma.child.findUnique({
      where: { id: childId },
    });

    if (exists) {
      return res.status(400).json({ message: `Child with ID ${childId} already exists.` });
    }

    const newChild = await prisma.child.create({
      data: {
        id: childId,
        ...parsed,
      },
    });

    res.status(201).json({
      ...newChild,
      dob: newChild.dob.toISOString().split("T")[0],
      admissionDate: newChild.admissionDate.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error("Child create error:", error);
    res.status(500).json({ message: "Error saving child profile" });
  }
});

// PUT /api/children/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = childSchema.parse(req.body);

    const exists = await prisma.child.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Child not found" });
    }

    const updated = await prisma.child.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json({
      ...updated,
      dob: updated.dob.toISOString().split("T")[0],
      admissionDate: updated.admissionDate.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating child profile" });
  }
});

// DELETE /api/children/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.child.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Child not found" });
    }

    await prisma.child.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Child profile deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting child profile" });
  }
});

export default router;
