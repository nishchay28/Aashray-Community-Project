import prisma from "../lib/prisma";

export interface IWhatsappService {
  sendThankYouMessage(
    donorId: string,
    donorName: string,
    phoneNumber: string,
    amount: number
  ): Promise<boolean>;
  sendBirthdayWish(donorName: string, phoneNumber: string): Promise<boolean>;
  sendAnniversaryWish(donorName: string, phoneNumber: string): Promise<boolean>;
  sendEventInvitation(donorName: string, phoneNumber: string, eventName: string, date: Date): Promise<boolean>;
  sendReminderNotification(staffName: string, phoneNumber: string, title: string, date: Date): Promise<boolean>;
  sendReminderAlert(
    recipientName: string,
    phoneNumber: string,
    title: string,
    purpose: string | null,
    dateStr: string,
    timeStr: string
  ): Promise<{ success: boolean; messageId: string }>;
}

class WhatsappService implements IWhatsappService {
  private apiKey: string;
  private phoneNumberId: string;

  constructor() {
    this.apiKey = process.env.WHATSAPP_API_KEY || "whatsapp_api_key_placeholder";
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "whatsapp_phone_number_id_placeholder";
  }

  private async logMessage(
    donorId: string | null,
    donorName: string,
    phoneNumber: string,
    messageType: string,
    message: string,
    status: "Sent" | "Failed"
  ) {
    try {
      await prisma.whatsappLog.create({
        data: {
          donorId,
          donorName,
          phoneNumber,
          messageType,
          message,
          status,
          sentDate: new Date(),
        },
      });
    } catch (error) {
      console.error("Error logging WhatsApp message:", error);
    }
  }

  async sendThankYouMessage(
    donorId: string,
    donorName: string,
    phoneNumber: string,
    amount: number
  ): Promise<boolean> {
    const formattedAmount = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);

    const message = `Dear ${donorName}, thank you for your generous contribution of ${formattedAmount} to Aashray Care Home. Your support helps us care for children and families in need.`;

    console.log(`[WhatsApp Simulation] Sending Thank You to ${phoneNumber}:`);
    console.log(`Message: "${message}"`);
    console.log(`Using Key: ${this.apiKey.substring(0, 5)}... and Phone ID: ${this.phoneNumberId}`);

    // In the future, this is where the axios call to the WhatsApp Business API will be:
    // const url = `https://graph.facebook.com/v19.0/${this.phoneNumberId}/messages`;
    // await axios.post(url, { ... }, { headers: { Authorization: `Bearer ${this.apiKey}` } });

    const isSuccess = true; // Simulating success
    await this.logMessage(donorId, donorName, phoneNumber, "Donation Thank You", message, isSuccess ? "Sent" : "Failed");
    return isSuccess;
  }

  async sendBirthdayWish(donorName: string, phoneNumber: string): Promise<boolean> {
    const message = `Dear ${donorName}, Aashray Care Home wishes you a very Happy Birthday! Thank you for being a vital part of our family.`;
    console.log(`[WhatsApp Simulation] Birthday wish to ${phoneNumber}: "${message}"`);
    await this.logMessage(null, donorName, phoneNumber, "Birthday Wish", message, "Sent");
    return true;
  }

  async sendAnniversaryWish(donorName: string, phoneNumber: string): Promise<boolean> {
    const message = `Dear ${donorName}, Aashray Care Home wishes you a very Happy Anniversary! We are grateful for your continued support.`;
    console.log(`[WhatsApp Simulation] Anniversary wish to ${phoneNumber}: "${message}"`);
    await this.logMessage(null, donorName, phoneNumber, "Anniversary Wish", message, "Sent");
    return true;
  }

  async sendEventInvitation(donorName: string, phoneNumber: string, eventName: string, date: Date): Promise<boolean> {
    const message = `Dear ${donorName}, we cordially invite you to our upcoming event: ${eventName} on ${date.toDateString()}. We hope you can join us!`;
    console.log(`[WhatsApp Simulation] Event Invitation to ${phoneNumber}: "${message}"`);
    await this.logMessage(null, donorName, phoneNumber, "Event Invitation", message, "Sent");
    return true;
  }

  async sendReminderNotification(staffName: string, phoneNumber: string, title: string, date: Date): Promise<boolean> {
    const message = `Dear ${staffName}, this is a reminder for: "${title}" due on ${date.toDateString()}. Please check your dashboard.`;
    console.log(`[WhatsApp Simulation] Reminder Notification to ${phoneNumber}: "${message}"`);
    await this.logMessage(null, staffName, phoneNumber, "Staff Reminder", message, "Sent");
    return true;
  }

  async sendReminderAlert(
    recipientName: string,
    phoneNumber: string,
    title: string,
    purpose: string | null,
    dateStr: string,
    timeStr: string
  ): Promise<{ success: boolean; messageId: string }> {
    const message = `Reminder:
${title}

Date:
${dateStr} at ${timeStr}

Purpose:
${purpose || "Not Specified"}

Regards,
Aashray Care Home`;

    console.log(`\n================= [SIMULATED WHATSAPP REMINDER DISPATCH] =================`);
    console.log(`To: ${phoneNumber}`);
    console.log(`Message:\n${message}`);
    console.log(`========================================================================\n`);

    await this.logMessage(null, recipientName, phoneNumber, "Staff Reminder Alert", message, "Sent");

    return {
      success: true,
      messageId: `wa_${Date.now()}`,
    };
  }
}

export const whatsappService = new WhatsappService();
