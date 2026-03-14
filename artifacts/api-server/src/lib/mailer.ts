import nodemailer from "nodemailer";

function createTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = parseInt(process.env.SMTP_PORT ?? "587");
  const from = process.env.SMTP_FROM ?? "noreply@coreinventory.com";

  if (host && user && pass) {
    return { transport: nodemailer.createTransport({ host, port, auth: { user, pass } }), from };
  }
  return null;
}

export async function sendOtpEmail(email: string, code: string): Promise<void> {
  const config = createTransport();

  if (config) {
    await config.transport.sendMail({
      from: config.from,
      to: email,
      subject: "Your CoreInventory login code",
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f9fafb;border-radius:12px;">
          <div style="background:#fff;border-radius:10px;padding:32px;border:1px solid #e5e7eb;">
            <div style="text-align:center;margin-bottom:24px;">
              <div style="display:inline-block;background:#dcfce7;padding:14px;border-radius:12px;">
                <span style="font-size:32px;">📦</span>
              </div>
              <h1 style="margin:16px 0 4px;font-size:22px;color:#111827;">CoreInventory</h1>
              <p style="margin:0;color:#6b7280;font-size:14px;">Your one-time login code</p>
            </div>
            <div style="background:#f0fdf4;border:2px dashed #86efac;border-radius:10px;padding:20px;text-align:center;margin:24px 0;">
              <p style="margin:0 0 6px;color:#166534;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">Verification Code</p>
              <p style="margin:0;font-size:42px;font-weight:800;letter-spacing:0.15em;color:#15803d;font-family:monospace;">${code}</p>
            </div>
            <p style="color:#6b7280;font-size:13px;text-align:center;margin:0;">This code expires in <strong>10 minutes</strong>. Do not share it.</p>
          </div>
        </div>
      `,
    });
  } else {
    console.log(`\n🔑 [OTP] ${email} → ${code} (no SMTP configured)\n`);
  }
}
