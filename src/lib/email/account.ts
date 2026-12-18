import "server-only";
import { C, button, esc, layout, p } from "./booking";
import type { Email } from "./send";

/** Emails about a login: a code to confirm its email or change its
 *  password, a "Forgot password?" link, and the note that the password
 *  changed. They go to the login's own email. */

const FOOTER =
  "Sent by your website's admin. Nobody from Adeva4Wellness will ever ask you for this code.";

const codeBox = (code: string) =>
  `<p style="margin:18px 0 18px;font-family:Menlo,Consolas,monospace;font-size:32px;letter-spacing:8px;color:${C.green}">${esc(code)}</p>`;

export function codeEmail(
  to: string,
  name: string,
  code: string,
  purpose: "email" | "password",
): Email {
  const first = name.trim().split(/\s+/)[0];
  const what =
    purpose === "email"
      ? "confirm this email for your admin login"
      : "change your admin password";
  return {
    to,
    subject: `Your code: ${code}`,
    html: layout(
      "Your code",
      [
        p(`Hi ${esc(first)}, use this code to ${what}:`),
        codeBox(code),
        p("It works for 10 minutes, once.", true),
        p(
          purpose === "password"
            ? "Didn't ask for this? Then someone may know your password: change it in Settings, and let site support know."
            : "Didn't ask for this? You can ignore this email.",
          true,
        ),
      ].join(""),
      FOOTER,
    ),
    text: [
      `Hi ${first}, use this code to ${what}:`,
      "",
      code,
      "",
      "It works for 10 minutes, once.",
    ].join("\n"),
  };
}

export function resetEmail(to: string, name: string, url: string): Email {
  const first = name.trim().split(/\s+/)[0];
  return {
    to,
    subject: "Set a new admin password",
    html: layout(
      "Set a new password",
      [
        p(
          `Hi ${esc(first)}, someone asked to reset the password for your admin login. If it was you, set a new one here:`,
        ),
        button(url, "Set a new password"),
        p("The link works for 30 minutes, once.", true),
        p(
          "Didn't ask for this? You can ignore this email. Your password stays the same.",
          true,
        ),
      ].join(""),
      FOOTER,
    ),
    text: [
      `Hi ${first}, someone asked to reset the password for your admin login. If it was you, set a new one here:`,
      url,
      "",
      "The link works for 30 minutes, once. Didn't ask for this? Ignore this email: your password stays the same.",
    ].join("\n"),
  };
}

export function changedEmail(to: string, name: string, when: string): Email {
  const first = name.trim().split(/\s+/)[0];
  return {
    to,
    subject: "Your admin password was changed",
    html: layout(
      "Your password was changed",
      [
        p(
          `Hi ${esc(first)}, the password for your admin login was changed on ${esc(when)}. Every other device signed in with it has been signed out.`,
        ),
        p(
          "If this wasn't you, use Forgot password? on the sign-in page to set a new one, and let site support know.",
          true,
        ),
      ].join(""),
      FOOTER,
    ),
    text: [
      `Hi ${first}, the password for your admin login was changed on ${when}. Every other device signed in with it has been signed out.`,
      "",
      "If this wasn't you, use Forgot password? on the sign-in page to set a new one, and let site support know.",
    ].join("\n"),
  };
}
