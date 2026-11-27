import crypto from "node:crypto";
import nodemailer, { type Transporter } from "nodemailer";
import type { SendResult } from "./sms";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });
  }
  return transporter;
}

/** Sends an email through SMTP when configured, otherwise simulates it. */
export async function sendEmail(to: string, subject: string, html: string): Promise<SendResult> {
  const tx = getTransporter();

  if (tx) {
    const info = await tx.sendMail({
      from: process.env.SMTP_FROM || "CRM <no-reply@example.com>",
      to,
      subject,
      html,
    });
    return { providerId: info.messageId, simulated: false };
  }

  await new Promise((r) => setTimeout(r, 40 + Math.random() * 90));
  console.log(`[EMAIL:simulated] to=${to} subject=${subject}`);
  return { providerId: "sim-" + crypto.randomUUID().slice(0, 8), simulated: true };
}
