import cron, { ScheduledTask } from "node-cron";
import prisma from "../lib/prisma";
import { emailService } from "./email.service";

class ReminderSchedulerService {
  private cronJob: ScheduledTask | null = null;

  start() {
    console.log("[Scheduler Service] Initializing minute-level reminder scheduler...");
    // Run every minute: '0 * * * * *' or '* * * * *'
    this.cronJob = cron.schedule("* * * * *", async () => {
      try {
        await this.checkAndProcessReminders();
      } catch (error) {
        console.error("[Scheduler Service] Error in scheduler tick:", error);
      }
    });
  }

  stop() {
    if (this.cronJob) {
      this.cronJob.stop();
      console.log("[Scheduler Service] Scheduler stopped.");
    }
  }

  async checkAndProcessReminders() {
    const now = new Date();

    // 1. Find all Pending reminders
    const pendingReminders = await prisma.reminder.findMany({
      where: {
        status: "Pending",
      },
    });

    for (const reminder of pendingReminders) {
      const reminderDateTime = this.getReminderDateTime(reminder.reminderDate, reminder.reminderTime);

      // Check if it is due (reminderDateTime <= now)
      if (reminderDateTime <= now) {
        console.log(`[Scheduler Service] Reminder "${reminder.title}" is due. Triggering notifications.`);
        await this.dispatchNotifications(reminder, false);
        await this.handlePostDispatch(reminder);
      }
    }

    // 2. Mark overdue reminders
    // Check reminders in Pending or Sent state whose scheduled time is in the past
    const overdueRemindersToCheck = await prisma.reminder.findMany({
      where: {
        status: {
          in: ["Pending", "Sent"],
        },
      },
    });

    for (const reminder of overdueRemindersToCheck) {
      const reminderDateTime = this.getReminderDateTime(reminder.reminderDate, reminder.reminderTime);

      if (now > reminderDateTime && reminder.status !== "Overdue") {
        console.log(`[Scheduler Service] Marking reminder "${reminder.title}" as Overdue.`);
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { status: "Overdue" },
        });

        await prisma.reminderHistory.create({
          data: {
            reminderId: reminder.id,
            action: "Updated",
            oldValue: reminder.status,
            newValue: "Overdue",
            performedBy: "system",
          },
        });
      }
    }

    // 3. Handle Escalations (High and Urgent reminders overdue for 24+ hours)
    const overdueReminders = await prisma.reminder.findMany({
      where: {
        status: "Overdue",
        escalated: false,
        priority: {
          in: ["High", "Urgent"],
        },
      },
    });

    for (const reminder of overdueReminders) {
      const reminderDateTime = this.getReminderDateTime(reminder.reminderDate, reminder.reminderTime);
      const hoursOverdue = (now.getTime() - reminderDateTime.getTime()) / (1000 * 60 * 60);

      if (hoursOverdue >= 24) {
        console.log(`[Scheduler Service] ESCALATION triggered for Overdue task "${reminder.title}" (Overdue for ${hoursOverdue.toFixed(1)} hours).`);
        
        // Mark as escalated
        await prisma.reminder.update({
          where: { id: reminder.id },
          data: { escalated: true },
        });

        await prisma.reminderHistory.create({
          data: {
            reminderId: reminder.id,
            action: "Updated",
            oldValue: "Escalated: false",
            newValue: "Escalated: true",
            performedBy: "system",
          },
        });

        // Trigger escalation notification
        await this.dispatchNotifications(reminder, true);
      }
    }
  }

  private getReminderDateTime(reminderDate: Date, reminderTime: string): Date {
    const dateStr = reminderDate.toISOString().split("T")[0]; // YYYY-MM-DD
    const timeStr = reminderTime || "00:00";
    return new Date(`${dateStr}T${timeStr}:00`);
  }

  private async dispatchNotifications(reminder: any, isEscalation: boolean) {
    let userPrefs = null;
    if (reminder.assignedUserId) {
      userPrefs = await prisma.user.findUnique({
        where: { id: reminder.assignedUserId },
      });
    }

    // Notification Preferences (default to true if user details missing)
    const emailEnabled = userPrefs ? userPrefs.emailNotificationsEnabled : true;

    const dateStr = reminder.reminderDate.toISOString().split("T")[0];
    const timeStr = reminder.reminderTime;
    const taskTitle = isEscalation ? `ESCALATION: Overdue - ${reminder.title}` : reminder.title;
    const taskDesc = isEscalation
      ? `CRITICAL: The task "${reminder.title}" assigned to you is overdue by more than 24 hours. Please address immediately. Notes: ${reminder.notes || "None"}`
      : reminder.description;

    if (emailEnabled) {
      const res = await emailService.sendReminderEmail(
        reminder.email,
        taskTitle,
        reminder.purpose,
        dateStr,
        timeStr,
        taskDesc
      );
      await prisma.notificationLog.create({
        data: {
          reminderId: reminder.id,
          notificationType: "Email",
          recipient: reminder.email,
          status: res.success ? "Sent" : "Failed",
          responseMessage: res.error || null,
        },
      });
    }
  }

  private async handlePostDispatch(reminder: any) {
    if (reminder.repeatType && reminder.repeatType !== "None") {
      // Calculate next due date
      const nextDate = new Date(reminder.reminderDate);
      
      switch (reminder.repeatType) {
        case "Daily":
          nextDate.setDate(nextDate.getDate() + 1);
          break;
        case "Weekly":
          nextDate.setDate(nextDate.getDate() + 7);
          break;
        case "Monthly":
          nextDate.setMonth(nextDate.getMonth() + 1);
          break;
        case "Yearly":
          nextDate.setFullYear(nextDate.getFullYear() + 1);
          break;
      }

      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          reminderDate: nextDate,
          status: "Pending", // Roll back to Pending for next trigger
          escalated: false,  // Reset escalation
        },
      });

      await prisma.reminderHistory.create({
        data: {
          reminderId: reminder.id,
          action: "Rescheduled",
          oldValue: `Due: ${reminder.reminderDate.toISOString().split("T")[0]}`,
          newValue: `Due: ${nextDate.toISOString().split("T")[0]} (Repeat: ${reminder.repeatType})`,
          performedBy: "system",
        },
      });
    } else {
      // Non-repeating task -> mark status as "Sent"
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: {
          status: "Sent",
        },
      });

      await prisma.reminderHistory.create({
        data: {
          reminderId: reminder.id,
          action: "Updated",
          oldValue: "Pending",
          newValue: "Sent",
          performedBy: "system",
        },
      });
    }
  }
}

export const reminderSchedulerService = new ReminderSchedulerService();
