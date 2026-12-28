import "server-only";

import { businessInfo } from "@/lib/business-info";
import { bookingLookupUrl } from "@/lib/sms";
import { escapeHtml } from "@/lib/escape-html";
import { fetchWithRetry } from "@/lib/fetch-retry";

/**
 * Email via Resend (resend.com). Like SMS, it stays switched off until RESEND_API_KEY is set, and
 * a failure never breaks a booking — a customer who booked successfully must not see an error
 * because an email didn't go out.
 *
 * EMAIL_FROM must be an address on a domain verified in Resend, e.g.
 * "Silke Studio <booking@thesilkestudio.com>".
 */
const API_URL = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || !message.to) return false;

  try {
    // A momentary network or provider hiccup is retried; a rejected address is not.
    const response = await fetchWithRetry(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });
    if (!response.ok) {
      console.error("Email failed", response.status, await response.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Email request failed", error);
    return false;
  }
}

/** Shared frame so every email looks like it came from the same place. */
function layout(title: string, lines: string[]): string {
  const body = lines.map((line) => `<p style="margin:0 0 12px">${line}</p>`).join("");
  // Same colour roles as the site: stone ground, the message on a white card, crimson for the name.
  return `<!doctype html><html><body style="margin:0;background:#f6f4f1;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#2a2a2a">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 20px;font-size:14px;letter-spacing:4px;font-weight:600;color:#6b0a13">SILKE STUDIO</p>
<div style="background:#ffffff;color:#2a2a2a;border:1px solid #e2ddd7;border-radius:8px;padding:28px 24px">
<h1 style="margin:0 0 20px;font-family:Georgia,serif;font-size:24px;font-weight:500">${title}</h1>
${body}
</div>
<p style="margin:24px 0 0;font-size:14px;color:#66605b">${escapeHtml(businessInfo.address.line1)}, ${escapeHtml(businessInfo.address.line2)} · ${escapeHtml(businessInfo.phone)}</p>
</div></body></html>`;
}

interface BookingEmail {
  guestName: string;
  services: string;
  when: string;
  reference: string;
  dropoff?: boolean;
}

export function confirmationEmail(b: BookingEmail) {
  const first = escapeHtml(b.guestName.split(" ")[0] ?? b.guestName);
  const what = b.dropoff ? `Drop-off: ${b.services}` : b.services;
  return {
    subject: `Booking confirmed — ${b.when}`,
    text: [
      `Hi ${b.guestName.split(" ")[0]}, you're booked in.`,
      what,
      b.when,
      `Booking code: ${b.reference}`,
      `Change or cancel: ${bookingLookupUrl()}`,
      `Please cancel at least 24 hours before. Within 24 hours, or if you're running late, call ${businessInfo.phone}.`,
    ].join("\n"),
    html: layout("You're booked in", [
      `Hi ${first}, your booking is confirmed.`,
      `<strong>${escapeHtml(what)}</strong><br>${escapeHtml(b.when)}`,
      `Booking code: <strong style="letter-spacing:2px">${escapeHtml(b.reference)}</strong>`,
      `Need to change or cancel? <a href="${bookingLookupUrl()}" style="color:#0e201b;font-weight:600">Manage your booking</a> with your code and phone number.`,
      `Please cancel at least 24 hours before. Within 24 hours, or if you're running late, call ${escapeHtml(businessInfo.phone)}.`,
    ]),
  };
}

export function reminderEmail(b: BookingEmail) {
  const first = escapeHtml(b.guestName.split(" ")[0] ?? b.guestName);
  const what = b.dropoff ? `Drop-off: ${b.services}` : b.services;
  return {
    subject: `See you tomorrow — ${b.when}`,
    text: [
      `Hi ${b.guestName.split(" ")[0]}, a reminder of your booking tomorrow.`,
      what,
      b.when,
      `Can't make it? Cancel here so someone else can have the slot: ${bookingLookupUrl()}`,
    ].join("\n"),
    html: layout("See you tomorrow", [
      `Hi ${first}, a quick reminder of your booking.`,
      `<strong>${escapeHtml(what)}</strong><br>${escapeHtml(b.when)}`,
      `Can't make it? <a href="${bookingLookupUrl()}" style="color:#0e201b;font-weight:600">Cancel here</a> so someone else can have the slot.`,
    ]),
  };
}
