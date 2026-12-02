const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const config = require('../config/env');
const logger = require('../config/logger');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function getTransporter() {
  if (!transporter && isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

const emailService = {
  async sendAdminPasswordResetEmail({ toEmail, username, otp, resetLink, expiresMinutes = 15 }) {
    const subject = 'Kalaikoodam Fibre — Admin Password Reset OTP & Link';
    const textBody = [
      `Hello ${username},`,
      ``,
      `A password reset was requested for the Kalaikoodam Fibre Admin account.`,
      ``,
      `Verification OTP: ${otp}`,
      `Password Reset Link: ${resetLink}`,
      ``,
      `This OTP and link expire in ${expiresMinutes} minutes.`,
      `If you did not request this reset, please ignore this email.`,
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: #0A5D5D; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 20px;">Kalaikoodam Fibre</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #FFB703;">Admin Account Security & Recovery</p>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p>Hello <strong>${username}</strong>,</p>
          <p>Use the verification OTP below or click the reset button to set a new Admin password:</p>
          <div style="background: #F8F9FA; border: 1px dashed #0A5D5D; border-radius: 8px; padding: 16px; text-align: center; margin: 18px 0;">
            <div style="font-size: 12px; text-transform: uppercase; color: #475569; letter-spacing: 1px;">One-Time Verification Code</div>
            <div style="font-size: 30px; font-weight: bold; letter-spacing: 6px; color: #0A5D5D; margin-top: 6px;">${otp}</div>
          </div>
          <p style="text-align: center; margin: 22px 0;">
            <a href="${resetLink}" style="display: inline-block; background: #FB8500; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold;">
              Reset Admin Password
            </a>
          </p>
          <p style="font-size: 12px; color: #64748b;">Or open this link in your browser:<br />${resetLink}</p>
          <p style="font-size: 12px; color: #64748b;">This code expires in ${expiresMinutes} minutes.</p>
        </div>
      </div>
    `;

    if (isSmtpConfigured()) {
      const mailer = getTransporter();
      await mailer.sendMail({
        from: config.smtp.from,
        to: toEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
      logger.info(`Password reset email delivered via SMTP to ${toEmail}`);
      return { deliveryMode: 'SMTP' };
    }

    // Local / LAN fallback when SMTP credentials are not yet configured
    fs.mkdirSync(config.logsDir, { recursive: true });
    const outboxFile = path.join(config.logsDir, 'last-reset-email.txt');
    const outboxContent = [
      `=== LOCAL RESET EMAIL DISPATCH (${new Date().toISOString()}) ===`,
      `To: ${toEmail}`,
      `Subject: ${subject}`,
      ``,
      textBody,
      `==================================================================`,
      ``,
    ].join('\n');
    fs.writeFileSync(outboxFile, outboxContent, 'utf8');
    logger.warn(`SMTP not configured — wrote Admin reset OTP/link to ${outboxFile}`);
    logger.info(`Admin Reset OTP for ${toEmail}: ${otp} | Link: ${resetLink}`);
    return { deliveryMode: 'LOCAL_OUTBOX_LOG' };
  },
};

module.exports = emailService;
