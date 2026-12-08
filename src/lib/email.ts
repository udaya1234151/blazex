import { Resend } from "resend";

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "BlazeX Signals <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const resend = new Resend(apiKey);
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin-top:24px;"><a href="${params.ctaUrl}" style="display:inline-block;background:#E10600;color:#ffffff;padding:12px 24px;border-radius:8px;font-weight:700;text-decoration:none;">${params.ctaLabel}</a></div>`
      : "";

  const html = `
    <div style="background:#050505;color:#ffffff;font-family:Inter,Arial,sans-serif;padding:32px;">
      <div style="max-width:560px;margin:0 auto;background:#0D0D10;border:1px solid #22222A;border-radius:16px;padding:32px;">
        <div style="font-size:12px;letter-spacing:0.2em;color:#FF2D2D;font-weight:700;text-transform:uppercase;">BLAZEX SIGNALS</div>
        <h1 style="margin:12px 0 16px;font-size:22px;color:#ffffff;">${params.title}</h1>
        <p style="color:#B4B4C0;font-size:15px;line-height:1.6;white-space:pre-line;">${params.body}</p>
        ${ctaHtml}
        <hr style="border:none;border-top:1px solid #22222A;margin:28px 0 16px;" />
        <p style="color:#6E6E7A;font-size:12px;">BlazeX Software Solutions · Trading involves risk. Not financial advice.</p>
      </div>
    </div>
  `;

  try {
    const result = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html,
    });
    return { sent: true, id: result.data?.id };
  } catch (err) {
    console.error("Resend error:", err);
    return { sent: false, reason: String(err) };
  }
}
