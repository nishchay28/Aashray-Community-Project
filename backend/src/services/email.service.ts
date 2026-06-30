import * as nodemailer from "nodemailer";

type DeliveryResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

export interface IEmailService {
  sendReminderEmail(
    recipientEmail: string,
    title: string,
    purpose: string | null,
    dateStr: string,
    timeStr: string,
    description: string | null
  ): Promise<DeliveryResult>;
  verifyConnection(): Promise<DeliveryResult>;
}

class EmailService implements IEmailService {
  private transporter: nodemailer.Transporter | null = null;
  private isConfigured = false;

  constructor() {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 30_000,
        auth: {
          user,
          pass,
        },
      });
      this.isConfigured = true;
      console.log(`[Email Service] SMTP Transporter configured with host: ${host}`);
    } else {
      console.warn("[Email Service] SMTP configuration is incomplete. Email delivery is disabled.");
    }
  }

  async verifyConnection(): Promise<DeliveryResult> {
    if (!this.isConfigured || !this.transporter) {
      return { success: false, error: "SMTP configuration is incomplete." };
    }

    try {
      await this.transporter.verify();
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown SMTP error";
      return { success: false, error: message };
    }
  }

  async sendReminderEmail(
    recipientEmail: string,
    title: string,
    purpose: string | null,
    dateStr: string,
    timeStr: string,
    description: string | null
  ): Promise<DeliveryResult> {
    const subject = `Reminder: ${title}`;
    const bodyText = `Hello,

This is a reminder regarding:

Title: ${title}
Purpose: ${purpose || "Not Specified"}
Date/Time: ${dateStr} at ${timeStr}
Description: ${description || "None"}

Regards,
Aashray Care Home`;

    const bodyHtml = `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #196A5C; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #196A5C; padding: 20px; text-align: center; color: white;">
        <h2 style="margin: 0; font-size: 20px;">Aashray Care Home</h2>
        <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.8;">NGO Task Reminder</p>
      </div>
      <div style="padding: 24px; color: #334155; line-height: 1.6;">
        <p style="font-size: 16px; margin-top: 0;">Hello,</p>
        <p>This is a reminder regarding the following task:</p>
        <div style="background-color: #f8fafc; border-left: 4px solid #196A5C; padding: 16px; margin: 20px 0; border-radius: 0 4px 4px 0;">
          <p style="margin: 0 0 8px 0;"><strong>Title:</strong> ${title}</p>
          <p style="margin: 0 0 8px 0;"><strong>Purpose:</strong> ${purpose || "Not Specified"}</p>
          <p style="margin: 0 0 8px 0;"><strong>Date/Time:</strong> ${dateStr} at ${timeStr}</p>
          <p style="margin: 0;"><strong>Description:</strong> ${description || "None"}</p>
        </div>
        <p>Please review your dashboard and update the status once completed.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">Regards,<br />Aashray Care Home Team</p>
      </div>
    </div>`;

    if (this.isConfigured && this.transporter) {
      try {
        const info = await this.transporter.sendMail({
          from: `"Aashray Care Home" <${process.env.SMTP_USER}>`,
          to: recipientEmail,
          subject,
          text: bodyText,
          html: bodyHtml,
        });
        console.log(`[Email Service] Email sent successfully to ${recipientEmail}. Message ID: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
      } catch (err: any) {
        console.error(`[Email Service] SMTP error sending to ${recipientEmail}:`, err);
        return { success: false, error: err.message };
      }
    }

    return { success: false, error: "SMTP configuration is incomplete." };
  }
}

export const emailService = new EmailService();
