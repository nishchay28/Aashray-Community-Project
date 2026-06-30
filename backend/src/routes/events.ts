import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const eventSchema = z.object({
  name: z.string().min(1, "Event name is required"),
  date: z.string().transform((val) => new Date(val)),
  type: z.string().min(1, "Event type is required"),
  description: z.string().optional().nullable(),
  budget: z.number().min(0, "Budget must be a non-negative number").optional().nullable(),
  coordinator: z.string().min(1, "Coordinator is required"),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/events
router.get("/", async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { date: "desc" },
    });

    const formatted = events.map((e) => ({
      ...e,
      date: e.date.toISOString().split("T")[0],
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching events" });
  }
});

// GET /api/events/:id
router.get("/:id", async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
    });

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json({
      ...event,
      date: event.date.toISOString().split("T")[0],
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching event details" });
  }
});

// POST /api/events
router.post("/", async (req, res) => {
  try {
    const parsed = eventSchema.parse(req.body);

    const newEvent = await prisma.event.create({
      data: parsed,
    });

    res.status(201).json({
      ...newEvent,
      date: newEvent.date.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error saving event" });
  }
});

// PUT /api/events/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = eventSchema.parse(req.body);

    const exists = await prisma.event.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Event not found" });
    }

    const updated = await prisma.event.update({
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
    res.status(500).json({ message: "Error updating event" });
  }
});

// DELETE /api/events/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.event.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Event not found" });
    }

    await prisma.event.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting event" });
  }
});

export default router;
