"use client";

import AddressField from "@/components/admin/AddressField/AddressField";
import {
  DIAGNOSES,
  OTHER_CONDITIONS,
  STOP_CONDITIONS,
} from "@/lib/bookingConfig";
import { RELATIONS, sameName, type IntakeForm } from "@/lib/bookingRequest";
import {
  CONSENT_AGREE,
  PHOTO_NO,
  PHOTO_QUESTION,
  PHOTO_YES,
  WAIVER,
  WAIVER_PARTIES,
  WAIVER_TITLE,
} from "@/lib/consent";
import styles from "@/components/BookPage/BookWizard/BookWizard.module.css";
import { DateSelect, Field } from "./fields";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

/** Dionna's Intake, Consent & Release form: about you, goals, health,
 *  emergency contact, the full waiver, the photo release and a typed
 *  signature. Used inside the booking tool (first visits) and on the
 *  form page a client opens from an email link. */

export type IntakeValues = {
  dob: string;
  address: string;
  occupation: string;
  goal1: string;
  goal2: string;
  goal3: string;
  conditions: string[];
  otherCondition: string;
  diagnoses: string[];
  otherDiagnosis: string;
  medications: string;
  allergies: string;
  emName: string;
  emRelation: string;
  emPhone: string;
  waiver: boolean;
  photo: "" | "yes" | "no";
  signature: string;
};

export const emptyIntake: IntakeValues = {
  dob: "",
  address: "",
  occupation: "",
  goal1: "",
  goal2: "",
  goal3: "",
  conditions: [],
  otherCondition: "",
  diagnoses: [],
  otherDiagnosis: "",
  medications: "",
  allergies: "",
  emName: "",
  emRelation: "",
  emPhone: "",
  waiver: false,
  photo: "",
  signature: "",
};

const digits = (v: string) => v.replace(/\D/g, "").length;

/** What's still needed, part by part. `signer` is the full name the
 *  signature has to match. */
export function intakeMissing(v: IntakeValues, signer: string) {
  return {
    dob: !v.dob,
    goal1: !v.goal1.trim(),
    emName: !v.emName.trim(),
    emRelation: !v.emRelation,
    emPhone: digits(v.emPhone) < 10,
    waiver: !v.waiver,
    photo: !v.photo,
    signature: !sameName(v.signature, signer),
  };
}

export const intakeDone = (v: IntakeValues, signer: string) =>
  !Object.values(intakeMissing(v, signer)).some(Boolean);

/** True when a Biomagnetic session can't go ahead (see STOP_CONDITIONS). */
export const intakeStops = (v: IntakeValues, biomagnetic: boolean) =>
  biomagnetic && v.conditions.some((c) => STOP_CONDITIONS.includes(c));

/** The form as it's sent to the server. */
export const toIntakeForm = (v: IntakeValues): IntakeForm => ({
  dob: v.dob,
  address: v.address,
  occupation: v.occupation,
  goals: [v.goal1, v.goal2, v.goal3],
  conditions: v.conditions,
  otherCondition: v.otherCondition,
  diagnoses: v.diagnoses,
  otherDiagnosis: v.otherDiagnosis,
  medications: v.medications,
  allergies: v.allergies,
  emName: v.emName,
  emRelation: v.emRelation,
  emPhone: v.emPhone,
  waiver: v.waiver,
  photo: v.photo,
  signature: v.signature,
});

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** A phone number as (602) 555-5555 while it's typed. */
function formatPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

export default function IntakeFields({
  v,
  set,
  signer,
  forChild,
  biomagnetic,
  tried,
}: {
  v: IntakeValues;
  set: <K extends keyof IntakeValues>(key: K, value: IntakeValues[K]) => void;
  /** The full name the signature must match. */
  signer: string;
  forChild: boolean;
  biomagnetic: boolean;
  /** After a Continue that couldn't go on: rings what's still needed. */
  tried: boolean;
}) {
  const site = useSite();
  const bad = intakeMissing(v, signer);
  const miss = (b: boolean) => (tried && b ? styles.missing : "");
  const stopped = intakeStops(v, biomagnetic);

  return (
    <>
      <div className={styles.block}>
        <p className={styles.blockTitle}>
          About {forChild ? "your child" : "you"}
        </p>
        <div className={styles.fields}>
          <DateSelect
            label={forChild ? "Your date of birth" : "Date of birth"}
            value={v.dob}
            onChange={(x) => set("dob", x)}
            invalid={tried && bad.dob}
          />
          <Field
            label='Occupation (optional)'
            value={v.occupation}
            onChange={(x) => set("occupation", x)}
            optional
          />
          <AddressField
            label='Home address (optional)'
            value={v.address}
            onChange={(x) => set("address", x)}
            autoComplete='street-address'
            placeholder='Start typing your address'
            classes={{
              field: `${styles.field} ${styles.wide}`,
              label: styles.label,
              input: styles.input,
            }}
          />
        </div>
      </div>

      <div className={styles.block}>
        <p className={styles.blockTitle}>What would you like to achieve?</p>
        <div className={styles.fields}>
          <Field
            label='Goal 1'
            invalid={tried && bad.goal1}
            value={v.goal1}
            onChange={(x) => set("goal1", x)}
            wide
          />
          <Field
            label='Goal 2 (optional)'
            value={v.goal2}
            onChange={(x) => set("goal2", x)}
            optional
            wide
          />
          <Field
            label='Goal 3 (optional)'
            value={v.goal3}
            onChange={(x) => set("goal3", x)}
            optional
            wide
          />
        </div>
      </div>

      <fieldset className={styles.block}>
        <legend className={styles.blockTitle}>
          {forChild
            ? "Does your child currently have any of these?"
            : "Do you currently have any of these?"}
        </legend>
        <div className={styles.checkGrid}>
          {[...STOP_CONDITIONS, ...OTHER_CONDITIONS].map((c) => (
            <label key={c} className={styles.check}>
              <input
                type='checkbox'
                checked={v.conditions.includes(c)}
                onChange={() => set("conditions", toggle(v.conditions, c))}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
        <Field
          label='Other (optional)'
          value={v.otherCondition}
          onChange={(x) => set("otherCondition", x)}
          optional
          wide
        />

        {stopped && (
          <div className={styles.stop} role='alert'>
            <p className={styles.stopTitle}>Please text Dionna first</p>
            <p>
              Biomagnetic sessions aren&apos;t suitable with an implanted
              electronic medical device, during pregnancy, or after recent
              chemotherapy or a heart bypass. Dionna can talk through what might
              suit you instead.
            </p>
            <a href={site.sms} className={styles.stopLink}>
              Text {site.phone} →
            </a>
          </div>
        )}
      </fieldset>

      <fieldset className={styles.block}>
        <legend className={styles.blockTitle}>
          Any other clinical diagnosis?
        </legend>
        <div className={styles.checkGrid}>
          {DIAGNOSES.map((c) => (
            <label key={c} className={styles.check}>
              <input
                type='checkbox'
                checked={v.diagnoses.includes(c)}
                onChange={() => set("diagnoses", toggle(v.diagnoses, c))}
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
        <Field
          label='Other (optional)'
          value={v.otherDiagnosis}
          onChange={(x) => set("otherDiagnosis", x)}
          optional
          wide
        />
      </fieldset>

      <div className={styles.block}>
        <p className={styles.blockTitle}>Medications &amp; allergies</p>
        <div className={styles.fields}>
          <Field
            label='Medications you take (optional)'
            value={v.medications}
            onChange={(x) => set("medications", x)}
            optional
            wide
          />
          <Field
            label='Allergies (optional)'
            value={v.allergies}
            onChange={(x) => set("allergies", x)}
            optional
            wide
          />
        </div>
      </div>

      <div className={styles.block}>
        <p className={styles.blockTitle}>Emergency contact</p>
        <div className={`${styles.fields} ${styles.emFields}`}>
          <Field
            label='Name'
            value={v.emName}
            invalid={tried && bad.emName}
            onChange={(x) => set("emName", x)}
          />
          <label className={styles.field}>
            <span className={styles.label}>Relation</span>
            <select
              className={`${styles.input} ${styles.select} ${tried && bad.emRelation ? styles.inputMissing : ""}`}
              value={v.emRelation}
              onChange={(e) => set("emRelation", e.target.value)}
              aria-invalid={(tried && bad.emRelation) || undefined}
              required
            >
              <option value='' disabled>
                Choose one
              </option>
              {RELATIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <Field
            label='Phone'
            type='tel'
            value={v.emPhone}
            invalid={tried && bad.emPhone}
            onChange={(x) => set("emPhone", formatPhone(x))}
            inputMode='tel'
            placeholder='(602) 555-5555'
          />
        </div>
      </div>

      <div className={styles.block}>
        <p className={styles.blockTitle}>Consent &amp; release</p>
        <p className={styles.waiverLead}>
          Please read it all the way through. It scrolls.
        </p>
        <div
          className={`${styles.waiver} ${styles.waiverFull}`}
          data-lenis-prevent
          tabIndex={0}
          aria-label={WAIVER_TITLE}
        >
          <p className={styles.waiverTitle}>{WAIVER_TITLE}</p>
          <p>{WAIVER_PARTIES}</p>
          {WAIVER.map((section) => (
            <section key={section.title} className={styles.waiverPart}>
              <p className={styles.waiverHead}>{section.title}</p>
              <WaiverLines lines={section.lines} />
            </section>
          ))}
        </div>
        <label className={`${styles.check} ${miss(bad.waiver)}`}>
          <input
            type='checkbox'
            checked={v.waiver}
            onChange={(e) => set("waiver", e.target.checked)}
          />
          <span>{CONSENT_AGREE}</span>
        </label>
      </div>

      <div className={styles.block}>
        <p className={styles.blockTitle}>{PHOTO_QUESTION}</p>
        <div
          className={`${styles.options} ${styles.optionsStack} ${miss(bad.photo)}`}
        >
          {(["yes", "no"] as const).map((x) => (
            <label
              key={x}
              className={`${styles.option} ${v.photo === x ? styles.optionOn : ""}`}
            >
              <input
                type='radio'
                name='photo'
                className={styles.radio}
                checked={v.photo === x}
                onChange={() => set("photo", x)}
              />
              <span className={styles.optionMeta}>
                {x === "yes" ? PHOTO_YES : PHOTO_NO}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <p className={styles.blockTitle}>Signature</p>
        <Field
          label={
            forChild
              ? "Type your full name to sign as parent or guardian"
              : "Type your full name to sign"
          }
          value={v.signature}
          onChange={(x) => set("signature", x)}
          invalid={tried && bad.signature}
          signature
          wide
        />
        {v.signature.trim() && bad.signature && (
          <p className={styles.signHint}>
            {signer.trim()
              ? `Please type your full name exactly as it's shown: ${signer.trim()}`
              : "Please fill in your full name at the top first."}
          </p>
        )}
        <p className={styles.optionMeta}>
          Typing your name here is your signature. It&apos;s saved with the
          date, the time and the device you sign on.
        </p>
      </div>
    </>
  );
}

/** Lines of the waiver: a run of "• " lines becomes one list. */
export function WaiverLines({ lines }: { lines: string[] }) {
  const out: { list?: string[]; text?: string }[] = [];
  for (const line of lines) {
    if (line.startsWith("• ")) {
      const last = out.at(-1);
      if (last?.list) last.list.push(line.slice(2));
      else out.push({ list: [line.slice(2)] });
    } else out.push({ text: line });
  }
  return (
    <>
      {out.map((part, i) =>
        part.list ? (
          <ul key={i} className={styles.waiverList}>
            {part.list.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{part.text}</p>
        ),
      )}
    </>
  );
}
