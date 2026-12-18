import "server-only";

/** Sends email through Resend (resend.com). Needs RESEND_API_KEY and
 *  EMAIL_FROM; without them nothing is sent and a line is logged, so a
 *  booking never fails because of email. */

/** A file sent with an email: its name and its bytes in base64. */
export type Attachment = { filename: string; content: string };

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: Attachment[];
};

export const emailConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** True when Resend took the email. Never throws. */
export async function sendEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.warn(
      `[email] Not sent ("${email.subject}"): RESEND_API_KEY or EMAIL_FROM isn't set.`,
    );
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(email.replyTo && { reply_to: email.replyTo }),
        ...(email.attachments?.length && { attachments: email.attachments }),
      }),
      signal: AbortSignal.timeout(email.attachments?.length ? 20_000 : 10_000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(
        `[email] Resend refused "${email.subject}" (${response.status}): ${detail.slice(0, 300)}`,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[email] Couldn't reach Resend for "${email.subject}"`, error);
    return false;
  }
}
