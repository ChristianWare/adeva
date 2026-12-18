"use client";

import { shortDate } from "@/lib/admin/data";
import { FORM_NAME, PHOTO_NO, PHOTO_YES } from "@/lib/consent";
import type { SignedForm } from "@/lib/documents";
import Logo from "@/components/shared/Logo/Logo";
import PrintBar from "./PrintBar";
import styles from "./Doc.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

const AZ = "America/Phoenix";

/** A client's signed intake and consent form, as they filled it in. */
export default function SignedFormDoc({ f }: { f: SignedForm }) {
  const site = useSite();
  const i = f.intake;
  const signed = new Date(f.signedAt);
  const signedText = `${signed.toLocaleDateString("en-US", {
    timeZone: AZ,
    month: "long",
    day: "numeric",
    year: "numeric",
  })} at ${signed
    .toLocaleTimeString("en-US", {
      timeZone: AZ,
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase()} (Arizona time)`;
  const goals = i.goals.map((g) => g.trim()).filter(Boolean);
  const flags = [
    ...i.conditions,
    ...(i.otherCondition?.trim() ? [i.otherCondition.trim()] : []),
  ];
  const diagnoses = [
    ...i.diagnoses,
    ...(i.otherDiagnosis?.trim() ? [i.otherDiagnosis.trim()] : []),
  ];

  return (
    <main className={styles.page}>
      <PrintBar
        note='Private: health details. Only you can open this.'
        pdf={`/api/admin/clients/${encodeURIComponent(f.id)}/form/pdf`}
      />
      <article className={styles.sheet}>
        <header className={styles.top}>
          <div>
            <Logo className={styles.logo} />
            <p className={styles.from}>
              Adeva4Wellness LLC
              <br />
              {site.area} · {site.email}
            </p>
          </div>
          <div>
            <h1 className={styles.docTitle}>{FORM_NAME}</h1>
            <p className={styles.meta}>
              <strong>{f.name}</strong>
              <br />
              Signed {signedText}
            </p>
          </div>
        </header>

        <section className={styles.section}>
          <p className={styles.label}>Client</p>
          <dl className={styles.dl}>
            <div>
              <dt>Name</dt>
              <dd>{f.name}</dd>
            </div>
            {f.child && (
              <div>
                <dt>Session for</dt>
                <dd>
                  {f.child.name}, born {shortDate(f.child.dob, true)}. Signed by{" "}
                  {f.name} as parent or guardian.
                </dd>
              </div>
            )}
            <div>
              <dt>{f.child ? "Parent's date of birth" : "Date of birth"}</dt>
              <dd>{i.dob ? shortDate(i.dob, true) : "Not given"}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{f.phone}</dd>
            </div>
            {f.email && (
              <div>
                <dt>Email</dt>
                <dd>{f.email}</dd>
              </div>
            )}
            {i.address?.trim() && (
              <div>
                <dt>Home address</dt>
                <dd>{i.address.trim()}</dd>
              </div>
            )}
            {i.occupation?.trim() && (
              <div>
                <dt>Occupation</dt>
                <dd>{i.occupation.trim()}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Goals</p>
          {goals.length ? (
            <ol className={styles.list}>
              {goals.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ol>
          ) : (
            <p className={styles.muted}>None given.</p>
          )}
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Health</p>
          <dl className={styles.dl}>
            <div>
              <dt>Health checklist</dt>
              <dd>{flags.length ? flags.join(", ") : "Nothing checked"}</dd>
            </div>
            <div>
              <dt>Other clinical diagnosis</dt>
              <dd>{diagnoses.length ? diagnoses.join(", ") : "Nothing"}</dd>
            </div>
            <div>
              <dt>Medications</dt>
              <dd>{i.medications?.trim() || "None listed"}</dd>
            </div>
            <div>
              <dt>Allergies</dt>
              <dd>{i.allergies?.trim() || "None listed"}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Emergency contact</p>
          <dl className={styles.dl}>
            <div>
              <dt>Name</dt>
              <dd>
                {i.emName}
                {i.emRelation ? ` (${i.emRelation})` : ""}
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{i.emPhone}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Consent</p>
          <div className={styles.consent}>
            <ConsentText lines={f.consent} />
          </div>
          {f.consentFromToday && (
            <p className={styles.muted} style={{ marginTop: "1rem" }}>
              This form was signed before the wording was saved with each
              signature, so the wording above is today&apos;s.
            </p>
          )}
          <dl className={styles.dl} style={{ marginTop: "1.6rem" }}>
            <div>
              <dt>Agreed to the consent and waiver</dt>
              <dd>{i.waiver ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Photo and testimonial release</dt>
              <dd>
                {i.photo === "yes"
                  ? PHOTO_YES
                  : i.photo === "no"
                    ? PHOTO_NO
                    : "Not answered"}
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Signature</p>
          <p className={styles.signature}>{i.signature}</p>
          <p className={styles.muted} style={{ marginTop: "0.8rem" }}>
            Typed by {f.name}{" "}
            {i.how === "link"
              ? "on the form link emailed to them"
              : "on the booking form"}
            , {signedText}.
            {i.signedFrom &&
              ` Signed from ${i.signedFrom.device}${i.signedFrom.ip ? `, network address ${i.signedFrom.ip}` : ""}.`}
          </p>
        </section>

        <footer className={styles.foot}>
          Kept by Adeva4Wellness LLC with the client&apos;s booking. Wellness
          support, not medical care. Results are based on each individual.
        </footer>
      </article>
    </main>
  );
}

/** The saved wording: "## " lines are headings, "• " lines bullets. */
function ConsentText({ lines }: { lines: string[] }) {
  const parts: { head?: string; list?: string[]; text?: string }[] = [];
  for (const line of lines) {
    if (line.startsWith("## ")) parts.push({ head: line.slice(3) });
    else if (line.startsWith("• ")) {
      const last = parts.at(-1);
      if (last?.list) last.list.push(line.slice(2));
      else parts.push({ list: [line.slice(2)] });
    } else parts.push({ text: line });
  }
  return (
    <>
      {parts.map((part, n) =>
        part.head ? (
          <p key={n} className={styles.consentHead}>
            {part.head}
          </p>
        ) : part.list ? (
          <ul key={n}>
            {part.list.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={n}>{part.text}</p>
        ),
      )}
    </>
  );
}
