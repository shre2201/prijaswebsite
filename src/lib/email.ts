import { Resend } from "resend";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "re_placeholder");
}

/**
 * Sender address. Resend's test sender (onboarding@resend.dev) ONLY delivers to the
 * email address that owns the Resend account — real clients won't receive anything.
 * Verify your domain in Resend, then set EMAIL_FROM, e.g. "Prijas Skincare <hello@yourdomain.in>".
 */
const FROM = process.env.EMAIL_FROM || "Prijas Skincare <onboarding@resend.dev>";

/** Where new-booking alerts go. */
const STUDIO_EMAIL = process.env.STUDIO_EMAIL || "prijasskincare@gmail.com";

const MODE_LABEL: Record<string, string> = { VIDEO: "Video call", PHONE: "Phone call", IN_PERSON: "In person, at the studio" };

/** Escape anything a visitor typed before it goes into an email. */
function esc(v: string) {
  return v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type SendResult = { ok: true; id?: string } | { ok: false; error: string };

/** Send through Resend; never throws, logs why if it couldn't send. */
async function send(msg: { to: string; subject: string; html: string; replyTo?: string }): Promise<SendResult> {
  if (!process.env.RESEND_API_KEY) {
    console.warn(`[email] RESEND_API_KEY is not set — "${msg.subject}" to ${msg.to} was NOT sent.`);
    return { ok: false, error: "RESEND_API_KEY is not set on the server" };
  }
  try {
    const { data, error } = await getResend().emails.send({ from: FROM, ...msg });
    if (error) {
      console.error(`[email] Resend rejected "${msg.subject}" to ${msg.to}:`, error.message);
      return { ok: false, error: error.message };
    }
    console.log(`[email] sent "${msg.subject}" to ${msg.to}`);
    return { ok: true, id: data?.id };
  } catch (e) {
    console.error(`[email] Failed to send "${msg.subject}" to ${msg.to}:`, e);
    return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}

/** What the admin Settings page shows about email delivery. */
export function emailConfig() {
  return {
    apiKeySet: Boolean(process.env.RESEND_API_KEY),
    from: FROM,
    studioEmail: STUDIO_EMAIL,
    usingTestSender: /@resend\.dev>?$/i.test(FROM),
  };
}

/** Admin → Settings → "Send test email". */
export async function sendTestEmail(to: string) {
  return send({
    to,
    subject: "Test email from the Prijas website",
    replyTo: STUDIO_EMAIL,
    html: layout(
      "Email is working.",
      p("If you’re reading this, the website can send email to this address. Booking confirmations go out the same way.") +
        muted(`Sent from ${esc(FROM)}.`)
    ),
  });
}

/** Shared layout in the website's palette (paper, ink, moss, clay). */
function layout(heading: string, body: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F4EEE4;font-family:'Helvetica Neue',Arial,sans-serif;color:#25201B">
  <div style="max-width:540px;margin:0 auto;padding:40px 24px">
    <p style="margin:0 0 28px;font-family:Georgia,'Times New Roman',serif;font-size:22px;color:#25201B">Prijas</p>
    <div style="background:#FBF8F3;border:1px solid #D9CDBA;padding:32px 28px">
      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;line-height:1.25;color:#25201B">${heading}</h1>
      ${body}
    </div>
    <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#665C51">
      Prijas Organic Skincare by Harsheen Kaur · +91 70218 27174 · prijasskincare@gmail.com
    </p>
  </div>
</body></html>`;
}

function detailsTable(rows: [string, string][]) {
  return `<table style="width:100%;border-collapse:collapse;margin:0 0 22px;border-top:1px solid #D9CDBA">
    ${rows
      .map(
        ([k, v]) => `<tr>
      <td style="padding:10px 0;border-bottom:1px solid #D9CDBA;font-family:'Courier New',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#A04B27;width:110px;vertical-align:top">${k}</td>
      <td style="padding:10px 0;border-bottom:1px solid #D9CDBA;font-size:14px;color:#25201B">${v}</td></tr>`
      )
      .join("")}
  </table>`;
}

const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#25201B">${t}</p>`;
const muted = (t: string) => `<p style="margin:0 0 16px;font-size:13px;line-height:1.65;color:#665C51">${t}</p>`;

interface BookingMail {
  to: string;
  name: string;
  date: string;
  timeSlot: string;
  mode: string;
}

/** To the client, right after they book: request received (Harsheen confirms it next). */
export async function sendBookingConfirmation({ to, name, date, timeSlot, mode }: BookingMail) {
  return send({
    to,
    subject: "We’ve received your consultation request — Prijas",
    replyTo: STUDIO_EMAIL,
    html: layout(
      "Thank you — your request is in.",
      p(`Hi ${esc(name)}, thank you for booking a consultation with Harsheen.`) +
        detailsTable([["Date", esc(date)], ["Time", esc(timeSlot)], ["How", MODE_LABEL[mode] ?? esc(mode)]]) +
        p("Harsheen will confirm the time with you shortly. If anything needs to change, just reply to this email.") +
        muted("Before you talk: notice how your skin behaves for a day or two — where it gets oily or dry, and anything that irritates it. It makes the conversation far more useful.")
    ),
  });
}

/** To the studio: a new booking came in. Reply goes straight to the client. */
export async function sendBookingNotification(b: BookingMail & { phone: string; concerns: string[]; notes?: string | null }) {
  return send({
    to: STUDIO_EMAIL,
    replyTo: b.to,
    subject: `New consultation: ${b.name} — ${b.date}, ${b.timeSlot}`,
    html: layout(
      "New consultation booked",
      detailsTable([
        ["Name", esc(b.name)],
        ["Date", esc(b.date)],
        ["Time", esc(b.timeSlot)],
        ["How", MODE_LABEL[b.mode] ?? esc(b.mode)],
        ["Phone", `<a href="tel:${esc(b.phone)}" style="color:#2D3E2B">${esc(b.phone)}</a>`],
        ["Email", `<a href="mailto:${esc(b.to)}" style="color:#2D3E2B">${esc(b.to)}</a>`],
        ["Concerns", esc(b.concerns.join(", ") || "—")],
        ...(b.notes ? ([["Notes", esc(b.notes)]] as [string, string][]) : []),
      ]) + muted("Confirm it in the admin panel under Bookings — the client gets an email when you do."),
    ),
  });
}

/** To the client when Harsheen confirms or cancels in the admin panel. */
export async function sendBookingStatusUpdate({ to, name, date, timeSlot, mode, status }: BookingMail & { status: "CONFIRMED" | "CANCELLED" }) {
  const confirmed = status === "CONFIRMED";
  return send({
    to,
    replyTo: STUDIO_EMAIL,
    subject: confirmed ? "Your consultation is confirmed — Prijas" : "Your consultation has been cancelled — Prijas",
    html: layout(
      confirmed ? "You’re confirmed." : "Your consultation was cancelled.",
      p(`Hi ${esc(name)},`) +
        detailsTable([["Date", esc(date)], ["Time", esc(timeSlot)], ["How", MODE_LABEL[mode] ?? esc(mode)]]) +
        (confirmed
          ? p("See you then. You’ll get the call link or studio address before your session — reply to this email if you need to reschedule.")
          : p("If you’d like to pick another time, you can book again on the website or simply reply to this email."))
    ),
  });
}

export async function sendOrderConfirmation({
  to,
  name,
  orderId,
  total,
}: {
  to: string;
  name: string;
  orderId: string;
  total: string;
}) {
  const ref = orderId.slice(-8).toUpperCase();
  return send({
    to,
    subject: `Order confirmed #${ref} — Prijas`,
    replyTo: STUDIO_EMAIL,
    html: layout(
      "Thank you — your order is confirmed.",
      p(`Hi ${esc(name)}, your payment went through and your order is confirmed.`) +
        detailsTable([["Order", `#${esc(ref)}`], ["Total", esc(total)]]) +
        p("Every product is made fresh, so we’ll be in touch when it’s ready to ship. Questions? Just reply to this email.")
    ),
  });
}
