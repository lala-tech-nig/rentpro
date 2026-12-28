const nodemailer = require('nodemailer');
const env = require('./env');

const hasSmtp = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

let transporter = null;
if (hasSmtp) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

function wrapBrandTemplate({ title, preheader = '', bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title></head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0F172A;">
  <span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">
        <tr><td style="padding:24px 28px;border-bottom:1px solid #F1F5F9;">
          <table role="presentation" cellspacing="0" cellpadding="0"><tr>
            <td style="width:36px;height:36px;background:#F97316;border-radius:10px;text-align:center;vertical-align:middle;color:#FFFFFF;font-weight:800;font-size:18px;">R</td>
            <td style="padding-left:10px;font-size:19px;font-weight:800;letter-spacing:-0.02em;color:#0F172A;">RENT<span style="color:#F97316;">PRO</span></td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:28px;">${bodyHtml}</td></tr>
        <tr><td style="padding:18px 28px;background:#FFF7ED;border-top:1px solid #FFEDD5;font-size:12px;color:#64748B;">
          © ${new Date().getFullYear()} RENTPRO Real Estate Platform. Smart, Verified Property Discovery & Management.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

async function sendEmail({ to, subject, html, text }) {
  if (!transporter) {
    console.log(`[MAILER:DEV] To: ${to} | Subject: ${subject}\n${text || ''}\n`);
    return { accepted: [to], simulated: true };
  }
  return transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text,
  });
}

async function sendOtpEmail({ to, name, code, purpose }) {
  const purposeLabel =
    purpose === 'register'
      ? 'Verify your new RENTPRO account'
      : purpose === 'login'
      ? 'Confirm your RENTPRO sign-in'
      : 'RENTPRO Security Verification';
  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#0F172A;">${purposeLabel}</h1>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#475569;">
      Hi ${name || 'there'}, use the one-time verification code below. It expires in <strong>${env.otpExpiresMinutes} minutes</strong>.
    </p>
    <div style="background:#FFF7ED;border:2px dashed #FB923C;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
      <span style="font-size:32px;font-weight:800;letter-spacing:0.25em;color:#EA580C;font-family:monospace;">${code}</span>
    </div>
    <p style="margin:0;font-size:13px;color:#64748B;">If you didn't request this code, please ignore this email or contact RENTPRO Trust & Safety immediately.</p>
  `;
  const html = wrapBrandTemplate({ title: purposeLabel, preheader: `Your RENTPRO OTP is ${code}`, bodyHtml });
  const text = `Your RENTPRO verification code is ${code}. Expires in ${env.otpExpiresMinutes} minutes.`;
  return sendEmail({ to, subject: `${code} — ${purposeLabel}`, html, text });
}

module.exports = { sendEmail, sendOtpEmail, wrapBrandTemplate, hasSmtp };
