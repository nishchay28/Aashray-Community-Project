import { Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

const reminderSchema = z.object({
  title: z.string().min(1, "Title is required"),
  purpose: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  personResponsible: z.string().optional().nullable(),
  email: z.string().trim().email("Invalid email"),
  reminderDate: z.string().transform((val) => new Date(val)),
  reminderTime: z.string().min(1, "Time is required"),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]),
  status: z.enum(["Pending", "Sent", "Completed", "Cancelled", "Overdue"]),
  repeatType: z.enum(["None", "Daily", "Weekly", "Monthly", "Yearly"]).default("None"),
  notes: z.string().optional().nullable(),
  assignedUserId: z.string().optional().nullable(),
});

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// GET /api/reminders/stats
// Calculates counts for dashboard widgets
router.get("/stats", async (req, res) => {
  try {
    const todayStr = new Date().toISOString().split("T")[0];
    const reminders = await prisma.reminder.findMany();

    const totalPending = reminders.filter((r) => r.status === "Pending" || r.status === "Sent").length;
    const completed = reminders.filter((r) => r.status === "Completed").length;
    const overdue = reminders.filter((r) => r.status === "Overdue").length;
    
    const todayCount = reminders.filter((r) => r.reminderDate.toISOString().split("T")[0] === todayStr).length;

    // Upcoming is Pending/Sent due after today
    const upcoming = reminders.filter((r) => {
      const rDateStr = r.reminderDate.toISOString().split("T")[0];
      return rDateStr > todayStr && (r.status === "Pending" || r.status === "Sent");
    }).length;

    const urgent = reminders.filter((r) => r.priority === "Urgent" && r.status !== "Completed" && r.status !== "Cancelled").length;
    const high = reminders.filter((r) => r.priority === "High" && r.status !== "Completed" && r.status !== "Cancelled").length;
    const dueToday = reminders.filter((r) => r.reminderDate.toISOString().split("T")[0] === todayStr && r.status !== "Completed" && r.status !== "Cancelled").length;

    res.json({
      totalPending,
      completed,
      overdue,
      today: todayCount,
      upcoming,
      urgent,
      high,
      dueToday,
    });
  } catch (error) {
    console.error("Error fetching reminder stats:", error);
    res.status(500).json({ message: "Error loading stats" });
  }
});

// GET /api/reminders
// Retrieves all reminders with optional user and logs
router.get("/", async (req, res) => {
  try {
    const reminders = await prisma.reminder.findMany({
      include: {
        assignedUser: {
          select: {
            username: true,
            name: true,
          },
        },
      },
      orderBy: { reminderDate: "asc" },
    });

    const formatted = reminders.map((r) => ({
      ...r,
      reminderDate: r.reminderDate.toISOString().split("T")[0],
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching reminders" });
  }
});

// GET /api/reminders/:id/history
// Retrieves history audit logs for a single reminder
router.get("/:id/history", async (req, res) => {
  try {
    const history = await prisma.reminderHistory.findMany({
      where: { reminderId: req.params.id },
      orderBy: { createdAt: "desc" },
    });
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: "Error fetching history logs" });
  }
});

// GET /api/reminders/:id
router.get("/:id", async (req, res) => {
  try {
    const reminder = await prisma.reminder.findUnique({
      where: { id: req.params.id },
      include: {
        assignedUser: {
          select: {
            username: true,
            name: true,
          },
        },
      },
    });

    if (!reminder) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    res.json({
      ...reminder,
      reminderDate: reminder.reminderDate.toISOString().split("T")[0],
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching reminder details" });
  }
});

// POST /api/reminders
router.post("/", async (req, res) => {
  try {
    const parsed = reminderSchema.parse(req.body);
    const user = req.user!;

    const newReminder = await prisma.$transaction(async (tx) => {
      const r = await tx.reminder.create({
        data: {
          ...parsed,
          createdBy: user.username,
        },
      });

      // Log History
      await tx.reminderHistory.create({
        data: {
          reminderId: r.id,
          action: "Created",
          newValue: `Reminder created by ${user.name}`,
          performedBy: user.username,
        },
      });

      return r;
    });

    res.status(201).json({
      ...newReminder,
      reminderDate: newReminder.reminderDate.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error("Error saving reminder:", error);
    res.status(500).json({ message: "Error saving reminder" });
  }
});

// PUT /api/reminders/:id
router.put("/:id", async (req, res) => {
  try {
    const parsed = reminderSchema.parse(req.body);
    const user = req.user!;

    const existing = await prisma.reminder.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Determine what changed for history log
      const changes: string[] = [];
      if (existing.title !== parsed.title) changes.push(`Title changed from "${existing.title}" to "${parsed.title}"`);
      if (existing.priority !== parsed.priority) changes.push(`Priority changed from "${existing.priority}" to "${parsed.priority}"`);
      if (existing.status !== parsed.status) changes.push(`Status changed from "${existing.status}" to "${parsed.status}"`);
      if (existing.reminderTime !== parsed.reminderTime) changes.push(`Time changed from "${existing.reminderTime}" to "${parsed.reminderTime}"`);
      
      const existingDateStr = existing.reminderDate.toISOString().split("T")[0];
      const parsedDateStr = parsed.reminderDate.toISOString().split("T")[0];
      if (existingDateStr !== parsedDateStr) {
        changes.push(`Date rescheduled from "${existingDateStr}" to "${parsedDateStr}"`);
      }

      // Check if status is shifting to Completed
      const dataUpdate: any = { ...parsed };
      if (parsed.status === "Completed" && existing.status !== "Completed") {
        dataUpdate.completedAt = new Date();
        dataUpdate.completedBy = user.username;
      }

      const r = await tx.reminder.update({
        where: { id: req.params.id },
        data: dataUpdate,
      });

      // Log History
      const isRescheduled = existingDateStr !== parsedDateStr;
      const isCompleted = parsed.status === "Completed" && existing.status !== "Completed";
      const isCancelled = parsed.status === "Cancelled" && existing.status !== "Cancelled";

      const action = isRescheduled 
        ? "Rescheduled" 
        : isCompleted 
        ? "Completed" 
        : isCancelled 
        ? "Cancelled" 
        : "Updated";

      await tx.reminderHistory.create({
        data: {
          reminderId: r.id,
          action,
          oldValue: isRescheduled ? existingDateStr : existing.status,
          newValue: isRescheduled ? parsedDateStr : parsed.status,
          performedBy: user.username,
        },
      });

      return r;
    });

    res.json({
      ...updated,
      reminderDate: updated.reminderDate.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    console.error("Error updating reminder:", error);
    res.status(500).json({ message: "Error updating reminder" });
  }
});

// PATCH /api/reminders/:id/status
// Short toggle for status updates
router.patch("/:id/status", async (req, res) => {
  try {
    const statusSchema = z.object({ status: z.enum(["Pending", "Sent", "Completed", "Cancelled", "Overdue"]) });
    const { status } = statusSchema.parse(req.body);
    const user = req.user!;

    const existing = await prisma.reminder.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const dataUpdate: any = { status };
      if (status === "Completed" && existing.status !== "Completed") {
        dataUpdate.completedAt = new Date();
        dataUpdate.completedBy = user.username;
      }

      const r = await tx.reminder.update({
        where: { id: req.params.id },
        data: dataUpdate,
      });

      const action = status === "Completed" 
        ? "Completed" 
        : status === "Cancelled" 
        ? "Cancelled" 
        : "Updated";

      await tx.reminderHistory.create({
        data: {
          reminderId: r.id,
          action,
          oldValue: existing.status,
          newValue: status,
          performedBy: user.username,
        },
      });

      return r;
    });

    res.json({
      ...updated,
      reminderDate: updated.reminderDate.toISOString().split("T")[0],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating status" });
  }
});

// DELETE /api/reminders/:id
router.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.reminder.findUnique({
      where: { id: req.params.id },
    });

    if (!exists) {
      return res.status(404).json({ message: "Reminder not found" });
    }

    await prisma.reminder.delete({
      where: { id: req.params.id },
    });

    res.json({ message: "Reminder deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting reminder" });
  }
});

// POST /api/reminders/trigger-scheduler
// Manually triggers the scheduler checks for testing
router.post("/trigger-scheduler", async (req, res) => {
  try {
    const { reminderSchedulerService } = require("../services/scheduler.service");
    await reminderSchedulerService.checkAndProcessReminders();
    res.json({ message: "Scheduler process executed successfully" });
  } catch (error: any) {
    console.error("Scheduler manual trigger error:", error);
    res.status(500).json({ message: "Error running scheduler: " + error.message });
  }
});

export default router;
