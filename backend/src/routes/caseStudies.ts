import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const caseStudySchema = z.object({
  childId: z.string().min(1, "Child ID is required"),
  familyBackground: z.string().optional().nullable(),
  educationStatus: z.string().optional().nullable(),
  behaviourNotes: z.string().optional().nullable(),
  psychologicalNotes: z.string().optional().nullable(),
  progressNotes: z.string().optional().nullable(),
  counsellorNotes: z.string().optional().nullable(),
  rehabilitationNotes: z.string().optional().nullable(),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/case-studies
router.get("/", async (req, res) => {
  try {
    const studies = await prisma.caseStudy.findMany({
      include: {
        child: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(studies);
  } catch (error) {
    res.status(500).json({ message: "Error fetching case studies" });
  }
});

// GET /api/case-studies/child/:childId
router.get("/child/:childId", async (req, res) => {
  try {
    const studies = await prisma.caseStudy.findMany({
      where: { childId: req.params.childId },
      orderBy: { createdAt: "desc" },
    });
    res.json(studies);
  } catch (error) {
    res.status(500).json({ message: "Error fetching case studies for child" });
  }
});

// POST /api/case-studies
router.post("/", async (req, res) => {
  try {
    const parsed = caseStudySchema.parse(req.body);

    const child = await prisma.child.findUnique({
      where: { id: parsed.childId },
    });

    if (!child) {
      return res.status(404).json({ message: "Child not found" });
    }

    const study = await prisma.caseStudy.create({
      data: parsed,
    });

    res.status(201).json(study);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error saving case study" });
  }
});

// PUT /api/case-studies/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = caseStudySchema.parse(req.body);

    const exists = await prisma.caseStudy.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Case study record not found" });
    }

    const updated = await prisma.caseStudy.update({
      where: { id: req.params.id },
      data: parsed,
    });

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating case study" });
  }
});

// DELETE /api/case-studies/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.caseStudy.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Case study record not found" });
    }

    await prisma.caseStudy.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Case study deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting case study" });
  }
});

export default router;
