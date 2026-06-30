import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const medicalRecordSchema = z.object({
  childId: z.string().min(1, "Child is required"),
  date: z.string().transform((val) => new Date(val)),
  doctorName: z.string().min(1, "Doctor name is required"),
  hospitalName: z.string().optional().nullable(),
  diagnosis: z.string().min(1, "Diagnosis is required"),
  symptoms: z.string().optional().nullable(),
  medicines: z.string().optional().nullable(),
  treatmentNotes: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable().transform((val) => (val ? new Date(val) : null)),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/medical
router.get("/", async (req, res) => {
  try {
    const records = await prisma.medicalRecord.findMany({
      include: {
        child: true,
      },
      orderBy: { date: "desc" },
    });

    const formatted = records.map((r) => ({
      ...r,
      date: r.date.toISOString().split("T")[0],
      followUpDate: r.followUpDate ? r.followUpDate.toISOString().split("T")[0] : null,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching medical records" });
  }
});

// GET /api/medical/child/:childId
router.get("/child/:childId", async (req, res) => {
  try {
    const records = await prisma.medicalRecord.findMany({
      where: { childId: req.params.childId },
      orderBy: { date: "desc" },
    });

    const formatted = records.map((r) => ({
      ...r,
      date: r.date.toISOString().split("T")[0],
      followUpDate: r.followUpDate ? r.followUpDate.toISOString().split("T")[0] : null,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching child medical timeline" });
  }
});

// POST /api/medical
router.post("/", async (req, res) => {
  try {
    const parsed = medicalRecordSchema.parse(req.body);

    // Verify child exists
    const child = await prisma.child.findUnique({
      where: { id: parsed.childId },
    });

    if (!child) {
      return res.status(404).json({ message: "Child not found" });
    }

    const record = await prisma.medicalRecord.create({
      data: parsed,
    });

    res.status(201).json({
      ...record,
      date: record.date.toISOString().split("T")[0],
      followUpDate: record.followUpDate ? record.followUpDate.toISOString().split("T")[0] : null,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error creating medical record" });
  }
});

// PUT /api/medical/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = medicalRecordSchema.parse(req.body);

    const exists = await prisma.medicalRecord.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Medical record not found" });
    }

    const updated = await prisma.medicalRecord.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json({
      ...updated,
      date: updated.date.toISOString().split("T")[0],
      followUpDate: updated.followUpDate ? updated.followUpDate.toISOString().split("T")[0] : null,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating medical record" });
  }
});

// DELETE /api/medical/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.medicalRecord.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Medical record not found" });
    }

    await prisma.medicalRecord.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Medical record deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting medical record" });
  }
});

export default router;
