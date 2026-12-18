import "server-only";
import { C, esc, layout, p, rows, type Row } from "./booking";
import type { Email } from "./send";

/** A message from the Contact page, to Dionna. Replying answers the
 *  person who sent it. */

export type ContactMessage = {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
};

export function contactEmail(m: ContactMessage, to: string): Email {
  const list: Row[] = [
    ["From", esc(m.name)],
    [
      "Email",
      `<a href="mailto:${esc(m.email)}" style="color:${C.green}">${esc(m.email)}</a>`,
    ],
    ...(m.phone ? ([["Phone", esc(m.phone)]] as Row[]) : []),
    ...(m.topic ? ([["Interested in", esc(m.topic)]] as Row[]) : []),
  ];
  return {
    to,
    subject: `New message from ${m.name}${m.topic ? `: ${m.topic}` : ""}`,
    html: layout(
      `New message from ${m.name}`,
      [
        rows(list),
        `<div style="margin:18px 0 6px;padding:16px 18px;border-radius:12px;background:${C.page}"><p style="margin:0;font-size:15px;line-height:1.6;color:${C.text}">${esc(m.message).replace(/\n/g, "<br>")}</p></div>`,
        p("Reply to this email to answer them.", true),
      ].join(""),
      "Sent by the Contact page on your website.",
    ),
    text: [
      `From: ${m.name}`,
      `Email: ${m.email}`,
      m.phone ? `Phone: ${m.phone}` : "",
      m.topic ? `Interested in: ${m.topic}` : "",
      "",
      m.message,
      "",
      "Reply to this email to answer them.",
    ]
      .filter((l, i, all) => l !== "" || all[i - 1] !== "")
      .join("\n"),
    replyTo: m.email,
  };
}
