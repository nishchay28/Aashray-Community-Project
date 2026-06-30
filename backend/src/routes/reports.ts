import { Router } from "express";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();

router.use(authenticateJWT);
router.use(requireRole(["ADMIN"]));

// Helper to calculate date boundaries
function getDateBoundaries(range: string, startStr?: string, endStr?: string) {
  const now = new Date();
  let start = new Date(now);
  let end = new Date(now);

  switch (range) {
    case "daily":
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "monthly":
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case "yearly":
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    case "custom":
      if (startStr) start = new Date(startStr);
      if (endStr) {
        end = new Date(endStr);
        end.setHours(23, 59, 59, 999);
      }
      break;
    default:
      // Default to last 30 days
      start.setDate(now.getDate() - 30);
      break;
  }

  return { start, end };
}

// GET /api/reports
router.get("/", async (req, res) => {
  try {
    const reportType = String(req.query.type || "donations"); // donations | inventory | reminders | visitors
    const range = String(req.query.range || "monthly");
    const startStr = req.query.startDate ? String(req.query.startDate) : undefined;
    const endStr = req.query.endDate ? String(req.query.endDate) : undefined;

    const { start, end } = getDateBoundaries(range, startStr, endStr);

    if (reportType === "donations") {
      const donations = await prisma.donation.findMany({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },
        include: {
          donor: true,
          items: true,
        },
        orderBy: { date: "desc" },
      });

      const totalAmount = donations.reduce((sum, item) => sum + item.amount, 0);
      const totalCount = donations.length;

      // Group by type
      const typeBreakdown: Record<string, { amount: number; count: number }> = {};
      donations.forEach((d) => {
        if (!typeBreakdown[d.type]) {
          typeBreakdown[d.type] = { amount: 0, count: 0 };
        }
        typeBreakdown[d.type].amount += d.amount;
        typeBreakdown[d.type].count += 1;
      });

      return res.json({
        reportType,
        range,
        timeframe: { start, end },
        summary: {
          totalAmount,
          totalCount,
          typeBreakdown,
        },
        data: donations.map(d => ({
          ...d,
          date: d.date.toISOString().split("T")[0]
        })),
      });
    }

    if (reportType === "inventory") {
      const transactions = await prisma.inventoryTransaction.findMany({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },
        include: {
          inventory: true,
        },
        orderBy: { date: "desc" },
      });

      const count = transactions.length;

      // Group by action
      const actionBreakdown: Record<string, number> = {
        "Donation Stock In": 0,
        "Manual Stock In": 0,
        "Stock Out": 0,
      };

      transactions.forEach((t) => {
        if (actionBreakdown[t.action] !== undefined) {
          actionBreakdown[t.action] += 1;
        } else {
          actionBreakdown[t.action] = 1;
        }
      });

      return res.json({
        reportType,
        range,
        timeframe: { start, end },
        summary: {
          totalTransactions: count,
          actionBreakdown,
        },
        data: transactions.map((t) => {
          let purpose = "";
          let approvedBy = "";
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
            quantity: t.quantity,
            unit: t.inventory.unit,
            action: t.action,
            user: t.user,
            purpose,
            approvedBy,
            remarks: remarksClean,
          };
        }),
      });
    }

    if (reportType === "reminders") {
      const reminders = await prisma.reminder.findMany({
        where: {
          reminderDate: {
            gte: start,
            lte: end,
          },
        },
        orderBy: { reminderDate: "asc" },
      });

      const totalReminders = reminders.length;
      const completedCount = reminders.filter((r) => r.status === "Completed").length;
      const pendingCount = reminders.filter((r) => r.status === "Pending").length;

      // Overdue is Pending and reminderDate < today
      const now = new Date();
      const overdueCount = reminders.filter((r) => r.status === "Pending" && new Date(r.reminderDate) < now).length;

      return res.json({
        reportType,
        range,
        timeframe: { start, end },
        summary: {
          totalReminders,
          completedCount,
          pendingCount,
          overdueCount,
        },
        data: reminders.map(r => ({
          ...r,
          reminderDate: r.reminderDate.toISOString().split("T")[0],
          date: r.reminderDate.toISOString().split("T")[0] // backward compatibility
        })),
      });
    }

    if (reportType === "visitors") {
      const visitors = await prisma.visitor.findMany({
        where: {
          date: {
            gte: start,
            lte: end,
          },
        },
        orderBy: { date: "desc" },
      });

      const totalVisitors = visitors.length;
      const totalPersons = visitors.reduce((sum, item) => sum + item.persons, 0);

      return res.json({
        reportType,
        range,
        timeframe: { start, end },
        summary: {
          totalVisitors,
          totalPersons,
        },
        data: visitors.map(v => ({
          ...v,
          date: v.date.toISOString().split("T")[0]
        })),
      });
    }

    if (reportType === "notifications") {
      const logs = await prisma.notificationLog.findMany({
        where: {
          sentAt: {
            gte: start,
            lte: end,
          },
        },
        include: {
          reminder: {
            select: {
              title: true,
              purpose: true,
            },
          },
        },
        orderBy: { sentAt: "desc" },
      });

      const totalSent = logs.filter((l) => l.status === "Sent").length;
      const totalFailed = logs.filter((l) => l.status === "Failed").length;

      return res.json({
        reportType,
        range,
        timeframe: { start, end },
        summary: {
          totalAttempts: logs.length,
          totalSent,
          totalFailed,
        },
        data: logs.map((l) => ({
          id: l.id,
          date: l.sentAt.toISOString().split("T")[0],
          time: l.sentAt.toISOString().split("T")[1].substring(0, 5),
          reminderTitle: l.reminder.title,
          purpose: l.reminder.purpose || "General",
          notificationType: l.notificationType,
          recipient: l.recipient,
          status: l.status,
          responseMessage: l.responseMessage || "-",
        })),
      });
    }

    res.status(400).json({ message: "Invalid report type" });
  } catch (error) {
    console.error("Report API error:", error);
    res.status(500).json({ message: "Error generating report" });
  }
});

export default router;
