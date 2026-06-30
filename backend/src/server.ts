import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "./lib/prisma";
import { authenticateJWT } from "./middleware/auth";

// Routes
import authRouter from "./routes/auth";
import donorsRouter from "./routes/donors";
import donationsRouter from "./routes/donations";
import inventoryRouter from "./routes/inventory";
import stockOutRouter from "./routes/stockOut";
import visitorsRouter from "./routes/visitors";
import childrenRouter from "./routes/children";
import medicalRouter from "./routes/medical";
import caseStudiesRouter from "./routes/caseStudies";
import eventsRouter from "./routes/events";
import remindersRouter from "./routes/reminders";
import reportsRouter from "./routes/reports";
import notificationsRouter from "./routes/notifications";
import { reminderSchedulerService } from "./services/scheduler.service";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Root check
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date() });
});

// Unified Dashboard Statistics API
app.get("/api/dashboard/stats", authenticateJWT, async (req, res) => {
  try {
    const userRole = req.user?.role;
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);

    // Fetch metrics based on permissions
    const visitorCountToday = await prisma.visitor.count({
      where: {
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const inventoryItems = await prisma.inventory.findMany();
    const totalInventoryCount = inventoryItems.length;
    const lowStockItems = inventoryItems.filter((i) => i.currentStock <= i.minimumStock);
    const lowStockCount = lowStockItems.length;

    // Grocery vs Furniture calculations
    const totalGroceryStock = inventoryItems
      .filter((i) => i.category.toLowerCase() === "grocery")
      .reduce((sum, item) => sum + item.currentStock, 0);

    const totalFurnitureAssets = inventoryItems
      .filter((i) => i.category.toLowerCase() === "furniture")
      .reduce((sum, item) => sum + item.currentStock, 0);

    // Recent Visitors for the dashboard widget
    const recentVisitorsRaw = await prisma.visitor.findMany({
      take: 5,
      orderBy: { date: "desc" },
    });
    const recentVisitors = recentVisitorsRaw.map((v) => ({
      ...v,
      date: v.date.toISOString().split("T")[0],
    }));

    // If STAFF, we limit information returned
    if (userRole === "STAFF") {
      return res.json({
        role: "STAFF",
        stats: {
          totalInventoryItems: totalInventoryCount,
          lowStockItems: lowStockCount,
          visitorsToday: visitorCountToday,
        },
        widgets: {
          recentVisitors,
          lowStockAlerts: lowStockItems.slice(0, 5),
        },
      });
    }

    // ADMIN metrics (full access)
    const donorCount = await prisma.donor.count();
    
    const donationsAggregation = await prisma.donation.aggregate({
      _sum: {
        amount: true,
      },
    });
    const totalDonationsAmount = donationsAggregation._sum.amount || 0;

    const activeChildrenCount = await prisma.child.count({
      where: {
        status: "Active",
      },
    });

    const upcomingEventsCount = await prisma.event.count({
      where: {
        date: {
          gte: today,
        },
      },
    });

    const pendingRemindersCount = await prisma.reminder.count({
      where: {
        status: "Pending",
      },
    });

    // Overdue reminders
    const overdueRemindersCount = await prisma.reminder.count({
      where: {
        status: "Pending",
        reminderDate: {
          lt: startOfDay,
        },
      },
    });

    // Detailed widgets (Admin only)
    const recentDonations = await prisma.donation.findMany({
      take: 5,
      include: {
        donor: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });

    const upcomingReminders = await prisma.reminder.findMany({
      where: {
        status: "Pending",
      },
      orderBy: { reminderDate: "asc" },
      take: 5,
    });

    const overdueReminders = await prisma.reminder.findMany({
      where: {
        status: "Pending",
        reminderDate: {
          lt: startOfDay,
        },
      },
      orderBy: { reminderDate: "asc" },
      take: 5,
    });

    res.json({
      role: "ADMIN",
      stats: {
        totalDonors: donorCount,
        totalDonations: totalDonationsAmount,
        totalInventoryItems: totalInventoryCount,
        lowStockItems: lowStockCount,
        visitorsToday: visitorCountToday,
        activeChildren: activeChildrenCount,
        upcomingEvents: upcomingEventsCount,
        pendingReminders: pendingRemindersCount,
        overdueReminders: overdueRemindersCount,
        totalGroceryStock,
        totalFurnitureAssets,
      },
      widgets: {
        recentDonations: recentDonations.map((d) => ({
          receipt: d.receipt,
          donor: d.donor.name,
          date: d.date.toISOString().split("T")[0],
          type: d.type,
          amount: d.amount,
        })),
        recentVisitors,
        lowStockAlerts: lowStockItems.slice(0, 5),
        upcomingReminders: upcomingReminders.map(r => ({
          ...r,
          reminderDate: r.reminderDate.toISOString().split("T")[0],
          date: r.reminderDate.toISOString().split("T")[0] // backward compatibility
        })),
        overdueReminders: overdueReminders.map(r => ({
          ...r,
          reminderDate: r.reminderDate.toISOString().split("T")[0],
          date: r.reminderDate.toISOString().split("T")[0] // backward compatibility
        })),
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ message: "Error loading dashboard metrics" });
  }
});

// Register routers
app.use("/api/auth", authRouter);
app.use("/api/donors", donorsRouter);
app.use("/api/donations", donationsRouter);
app.use("/api/inventory", inventoryRouter);
app.use("/api/stock-out", stockOutRouter);
app.use("/api/visitors", visitorsRouter);
app.use("/api/children", childrenRouter);
app.use("/api/medical", medicalRouter);
app.use("/api/case-studies", caseStudiesRouter);
app.use("/api/events", eventsRouter);
app.use("/api/reminders", remindersRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/notifications", notificationsRouter);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandle server error:", err);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  // Start the background cron scheduler
  reminderSchedulerService.start();
});
