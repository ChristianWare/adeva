"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EVENT_KINDS, toListed, type EventKind } from "@/lib/events";
import { useAdmin } from "../store";
import { Card, Field, PageHead, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

const REFUND =
  "Full refund up to 48 hours before. After that, your ticket can be transferred to someone else.";

export default function NewEvent() {
  const admin = useAdmin();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<EventKind>("class");
  const [day, setDay] = useState("");
  const [from, setFrom] = useState("10:00");
  const [to, setTo] = useState("11:00");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [mode, setMode] = useState<"link" | "tickets">("tickets");
  const [link, setLink] = useState("");
  const [price, setPrice] = useState("35");
  const [spots, setSpots] = useState("20");
  const [waitlist, setWaitlist] = useState(true);
  const [monthly, setMonthly] = useState(false);
  const [summary, setSummary] = useState("");
  const [bring, setBring] = useState("");
  const [refund, setRefund] = useState(REFUND);

  const ready = Boolean(title.trim() && day && venue.trim());

  const save = () => {
    if (!ready) return;
    admin.addEvent({
      ...toListed({
        id: `draft-${day}`,
        title: title.trim(),
        kind,
        start: `${day}T${from}:00-07:00`,
        end: `${day}T${to}:00-07:00`,
        venue: venue.trim(),
        address: address.trim(),
        price: price ? `$${price}` : "",
        summary: summary.trim(),
        photos: [],
      }),
      mode,
      draft: true,
      ...(mode === "tickets" && { spots: Number(spots) || 0, sold: 0 }),
    });
    router.push("/admin/events");
  };

  return (
    <div>
      <PageHead
        title='Add an event'
        sub='It goes on the Events page and the home page once you publish it.'
        back={{ href: "/admin/events", text: "Events" }}
      />

      <div className={ui.cols}>
        <div className={ui.stack}>
          <Card title='The basics'>
            <div className={ui.fields}>
              <Field label='Title' wide>
                <input
                  className={ui.input}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='Full Body Fascia Workshop'
                />
              </Field>
              <Field label='Kind'>
                <select
                  className={ui.input}
                  value={kind}
                  onChange={(e) => setKind(e.target.value as EventKind)}
                >
                  {EVENT_KINDS.map((k) => (
                    <option key={k.key} value={k.key}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Date'>
                <input
                  type='date'
                  className={ui.input}
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </Field>
              <Field label='Starts'>
                <input
                  type='time'
                  className={ui.input}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </Field>
              <Field label='Ends'>
                <input
                  type='time'
                  className={ui.input}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </Field>
              <Field label='Place'>
                <input
                  className={ui.input}
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder='Balencia Wellness Studio, Scottsdale'
                />
              </Field>
              <Field label='Address'>
                <input
                  className={ui.input}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </Field>
              <Field label='Short description' wide>
                <textarea
                  className={ui.input}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </Field>
              <Field label='What to bring (optional)' wide>
                <input
                  className={ui.input}
                  value={bring}
                  onChange={(e) => setBring(e.target.value)}
                  placeholder='A mat, water, comfortable clothes'
                />
              </Field>
              <div className={ui.wide}>
                <Toggle
                  title='Repeat every month'
                  note='Sets up the same class on the same weekday each month.'
                  checked={monthly}
                  onChange={setMonthly}
                />
              </div>
            </div>
          </Card>

          <Card title='Photos'>
            <button
              type='button'
              className={styles.drop}
              onClick={() =>
                admin.toast("Photo uploads turn on with the real backend")
              }
            >
              Add up to 5 photos
              <small>The first one is the cover.</small>
            </button>
          </Card>
        </div>

        <div className={ui.stack}>
          <Card title='Tickets'>
            <div className={styles.modes}>
              {(
                [
                  [
                    "tickets",
                    "Sell tickets here",
                    "Paid to you through Square, with an attendee list and reminders.",
                  ],
                  [
                    "link",
                    "Link to the host",
                    "A studio or partner sells the tickets on their own page.",
                  ],
                ] as ["tickets" | "link", string, string][]
              ).map(([key, t, n]) => (
                <label
                  key={key}
                  className={`${styles.mode} ${mode === key ? styles.modeOn : ""}`}
                >
                  <input
                    type='radio'
                    name='mode'
                    checked={mode === key}
                    onChange={() => setMode(key)}
                  />
                  <span className={styles.modeTitle}>{t}</span>
                  <span className={styles.modeNote}>{n}</span>
                </label>
              ))}
            </div>

            <div className={ui.fields} style={{ marginTop: "2rem" }}>
              {mode === "link" ? (
                <Field label="The host's ticket page" wide>
                  <input
                    type='url'
                    className={ui.input}
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder='https://'
                  />
                </Field>
              ) : (
                <>
                  <Field label='Ticket price'>
                    <span className={ui.prefix}>
                      <span>$</span>
                      <input
                        className={ui.input}
                        inputMode='numeric'
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                      />
                    </span>
                  </Field>
                  <Field label='Spots'>
                    <input
                      className={ui.input}
                      inputMode='numeric'
                      value={spots}
                      onChange={(e) => setSpots(e.target.value)}
                    />
                  </Field>
                  <div className={ui.wide}>
                    <Toggle
                      title='Waitlist when full'
                      note='People can leave their email for a spot.'
                      checked={waitlist}
                      onChange={setWaitlist}
                    />
                  </div>
                  <Field
                    label='Refund policy'
                    hint='Shown at checkout. Group classes also sign the Fascia release form.'
                    wide
                  >
                    <textarea
                      className={ui.input}
                      value={refund}
                      onChange={(e) => setRefund(e.target.value)}
                    />
                  </Field>
                </>
              )}
            </div>

            <div className={ui.formFoot}>
              <button
                type='button'
                className={ui.btn}
                disabled={!ready}
                onClick={save}
              >
                Save as a draft
              </button>
              <span className={ui.hint}>Needs a title, date and place.</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
