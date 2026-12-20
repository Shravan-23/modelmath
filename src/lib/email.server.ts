import nodemailer from "nodemailer";

export interface SendReportEmailParams {
  to: string;
  reportUrl: string;
  reportId: string;
  kind: "report" | "call" | "price_alert";
}

const SUBJECTS: Record<SendReportEmailParams["kind"], string> = {
  report: "Your ModelMath LLM cost report",
  call: "Your ModelMath cost report + Meterline intro",
  price_alert: "Price-drop alerts enabled for your ModelMath report",
};

function buildEmailBody(params: SendReportEmailParams): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = SUBJECTS[params.kind];
  const text = [
    "Here is your ModelMath LLM cost optimization report:",
    params.reportUrl,
    "",
    "You can revisit or share this link anytime. No account is required.",
  ].join("\n");

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 520px; margin: 0 auto; color: #111827;">
      <h2 style="font-size: 18px; margin-bottom: 12px;">${subject}</h2>
      <p style="font-size: 14px; line-height: 1.5; color: #374151;">
        Your workload breakdown and optimization levers are ready. Revisit or share your report anytime:
      </p>
      <p style="margin: 20px 0;">
        <a href="${params.reportUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-size: 14px; font-weight: 500;">
          Open cost report
        </a>
      </p>
      <p style="font-size: 12px; color: #6b7280;">
        Direct link: <a href="${params.reportUrl}" style="color: #2563eb;">${params.reportUrl}</a>
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendReportEmail(
  params: SendReportEmailParams,
): Promise<{ sent: boolean; skipped?: boolean }> {
  const user = process.env["SMTP_USER"]?.trim();
  const pass = process.env["SMTP_PASS"]?.trim();
  if (!user || !pass) {
    return { sent: false, skipped: true };
  }

  const host = process.env["SMTP_HOST"]?.trim() || "smtp.gmail.com";
  const port = Number(process.env["SMTP_PORT"] || "465");
  const body = buildEmailBody(params);

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env["SMTP_FROM"]?.trim() || `ModelMath <${user}>`,
      to: params.to,
      subject: body.subject,
      text: body.text,
      html: body.html,
    });
    return { sent: true };
  } catch (error) {
    console.error("smtp email error", error instanceof Error ? error.message : "unknown");
    return { sent: false };
  }
}
