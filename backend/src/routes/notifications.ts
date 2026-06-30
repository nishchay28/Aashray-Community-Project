import { Router } from "express";
import prisma from "../lib/prisma";
import { authenticateJWT } from "../middleware/auth";

const router = Router();

router.use(authenticateJWT);

// GET /api/notifications
// Retrieves the latest 20 notifications for the logged-in user
router.get("/", async (req, res) => {
  try {
    const userId = req.user!.id;

    const notifications = await prisma.notification.findMany({
      where: { userId },
      take: 20,
      orderBy: { createdAt: "desc" },
    });

    const unreadCount = await prisma.notification.count({
      where: { userId, readStatus: false },
    });

    res.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Error fetching notifications" });
  }
});

// PATCH /api/notifications/read-all
// Marks all notifications for the logged-in user as read
router.patch("/read-all", async (req, res) => {
  try {
    const userId = req.user!.id;

    await prisma.notification.updateMany({
      where: { userId, readStatus: false },
      data: { readStatus: true },
    });

    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({ message: "Error updating notifications" });
  }
});

// PATCH /api/notifications/:id/read
// Marks a single notification as read
router.patch("/:id/read", async (req, res) => {
  try {
    const userId = req.user!.id;
    const notificationId = req.params.id;

    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    if (notification.userId !== userId) {
      return res.status(403).json({ message: "Forbidden: Not your notification" });
    }

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { readStatus: true },
    });

    res.json(updated);
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ message: "Error updating notification" });
  }
});

export default router;
