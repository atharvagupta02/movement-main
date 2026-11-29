import nodemailer from "nodemailer";

/**
 * Creates and caches a Nodemailer transporter based on environment variables.
 * Supports:
 * - EMAIL_USER and EMAIL_PASS (Gmail 16-character App Password)
 * - Custom SMTP (SMTP_HOST, SMTP_PORT, SMTP_SECURE)
 */
const getTransporter = () => {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  // Strip spaces if user pasted a 16-character Google App Password with spaces ("xxxx xxxx xxxx xxxx")
  const cleanPass = pass.replace(/\s+/g, "");
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const port = Number(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 465;

  if (host) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: user.trim(), pass: cleanPass },
    });
  }

  // Gmail SMTP via SSL on port 465 provides highest delivery rate to Gmail Inbox
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: user.trim(),
      pass: cleanPass,
    },
  });
};

/**
 * Sends an email using Nodemailer.
 * Includes text fallback and high-priority headers for optimal inbox placement.
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const transporter = getTransporter();

  if (!transporter) {
    console.warn(
      `[EmailService] EMAIL_USER / EMAIL_PASS not set in backend/.env. Live email to "${to}" was skipped.`
    );
    return {
      sent: false,
      simulated: true,
      message: "SMTP not configured. Add EMAIL_USER and EMAIL_PASS in backend/.env",
    };
  }

  try {
    const fromAddress = process.env.EMAIL_FROM || `"Movement Rehab" <${user.trim()}>`;
    const info = await transporter.sendMail({
      from: fromAddress,
      to,
      replyTo: user.trim(),
      subject,
      text: text || html?.replace(/<[^>]*>?/gm, ""),
      html,
      headers: {
        "X-Priority": "1",
        "X-MSMail-Priority": "High",
        Importance: "high",
      },
    });
    console.log(`[EmailService] Email sent successfully to ${to}: ${info.messageId}`);
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[EmailService] Failed to send email to ${to}:`, err.message);
    return { sent: false, error: err.message };
  }
};
