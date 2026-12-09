"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BLANK_EVENT, checkEvent, type EventInput } from "@/lib/eventInput";
import { todayAZ } from "@/lib/bookingTimes";
import { EVENT_PHOTOS } from "@/lib/eventPhotos";
import { EVENT_KINDS, type EventKind } from "@/lib/events";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";
import AddressField from "../AddressField/AddressField";
import DateField from "../DateField/DateField";
import TimeField from "../TimeField/TimeField";

/** Add an event, or change one added here before. Saved as a draft or
 *  published: published events show on the home page (the next four) and
 *  on the Events page. */
export default function EventForm({
  id,
  initial,
}: {
  /** Set when changing a saved event. */
  id?: string;
  initial?: EventInput;
}) {
  const admin = useAdmin();
  const router = useRouter();
  const [f, setF] = useState<EventInput>(initial ?? BLANK_EVENT);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setError(null);
  };

  const togglePhoto = (src: string) =>
    setF((prev) => ({
      ...prev,
      photos: prev.photos.includes(src)
        ? prev.photos.filter((p) => p !== src)
        : prev.photos.length < 5
          ? [...prev.photos, src]
          : prev.photos,
    }));

  const save = async (publish: boolean) => {
    const input = { ...f, published: publish };
    const checked = checkEvent(input);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    setSaving(publish ? "publish" : "draft");
    const result = await admin.saveEvent(checked.event, id);
    setSaving(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/admin/events");
  };

  const editing = Boolean(id);
  // New events start today or later; a past event keeps its own date.
  const today = todayAZ();
  const wasLive = Boolean(initial?.published);

  return (
    <div>
      <PageHead
        title={editing ? "Change event" : "Add an event"}
        sub='Published events go on the home page (the next four) and the Events page.'
        back={{ href: "/admin/events", text: "Events" }}
      />

      <div className={ui.cols}>
        <div className={ui.stack}>
          <Card title='The basics'>
            <div className={ui.fields}>
              <Field label='Title' wide>
                <input
                  className={ui.input}
                  value={f.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder='Self Amor'
                />
              </Field>
              <Field label='Kind'>
                <select
                  className={ui.input}
                  value={f.kind}
                  onChange={(e) => set("kind", e.target.value as EventKind)}
                >
                  {EVENT_KINDS.map((k) => (
                    <option key={k.key} value={k.key}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </Field>
              <DateField
                label='Date'
                value={f.day}
                onChange={(day) => set("day", day)}
                min={initial?.day && initial.day < today ? initial.day : today}
              />
              <TimeField
                label='Starts'
                value={f.from}
                onChange={(t) => {
                  set("from", t);
                  // Keep the end after the start: an hour later if not.
                  if (f.to <= t) {
                    const [h, m] = t.split(":").map(Number);
                    const end = Math.min(h * 60 + m + 60, 23 * 60 + 45);
                    set(
                      "to",
                      `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`,
                    );
                  }
                }}
              />
              <TimeField
                label='Ends'
                value={f.to}
                after={f.from}
                onChange={(t) => set("to", t)}
              />
              <Field label='Place'>
                <input
                  className={ui.input}
                  value={f.venue}
                  onChange={(e) => set("venue", e.target.value)}
                  placeholder='Balencia Wellness Studio, Scottsdale'
                />
              </Field>
              <AddressField
                label='Address (optional)'
                value={f.address}
                onChange={(address) => set("address", address)}
                onPick={(place) => {
                  // Fill in the place too, if it's still empty and Google
                  // knows the business's name.
                  if (!f.venue.trim() && place.name) {
                    set(
                      "venue",
                      place.city ? `${place.name}, ${place.city}` : place.name,
                    );
                  }
                }}
                placeholder='Start typing an address or a studio'
              />
              <Field
                label='Short description'
                hint='One or two sentences. It shows on the event cards.'
                wide
              >
                <textarea
                  className={ui.input}
                  value={f.summary}
                  onChange={(e) => set("summary", e.target.value)}
                />
              </Field>
              <Field
                label='More about it (optional)'
                hint="For the event's own page. Leave a blank line between paragraphs."
                wide
              >
                <textarea
                  className={`${ui.input} ${styles.tall}`}
                  value={f.about}
                  onChange={(e) => set("about", e.target.value)}
                />
              </Field>
              <Field
                label="What you'll experience (optional)"
                hint='One per line, e.g. Guided group movement.'
                wide
              >
                <textarea
                  className={ui.input}
                  value={f.experience}
                  onChange={(e) => set("experience", e.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card title='Photos'>
            <p className={ui.muted}>
              Pick up to 5 from the site&apos;s photos. The first one you pick
              is the cover. {f.photos.length === 0 && "None picked: the first one is used."}
            </p>
            <div className={styles.photoGrid} role='group' aria-label='Photos'>
              {EVENT_PHOTOS.map((p) => {
                const at = f.photos.indexOf(p.src);
                return (
                  <button
                    key={p.src}
                    type='button'
                    className={`${styles.photoPick} ${at >= 0 ? styles.photoOn : ""}`}
                    aria-pressed={at >= 0}
                    aria-label={p.alt}
                    onClick={() => togglePhoto(p.src)}
                  >
                    <Image src={p.src} alt='' fill sizes='120px' />
                    {at >= 0 && (
                      <span className={styles.photoNum}>
                        {at === 0 ? "Cover" : at + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className={ui.hint} style={{ marginTop: "1.2rem" }}>
              Uploading your own photos comes later.
            </p>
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
                    "People pay on your site through Square. You see who's coming.",
                  ],
                  [
                    "text",
                    "People text you",
                    "The page shows the price and a button to text you to save a spot.",
                  ],
                  [
                    "link",
                    "Link to the host",
                    "A studio or partner sells the tickets on their own page.",
                  ],
                ] as [EventInput["mode"], string, string][]
              ).map(([key, t, n]) => (
                <label
                  key={key}
                  className={`${styles.mode} ${f.mode === key ? styles.modeOn : ""}`}
                >
                  <input
                    type='radio'
                    name='mode'
                    checked={f.mode === key}
                    onChange={() => set("mode", key)}
                  />
                  <span className={styles.modeTitle}>{t}</span>
                  <span className={styles.modeNote}>{n}</span>
                </label>
              ))}
            </div>

            <div className={ui.fields} style={{ marginTop: "2rem" }}>
              {f.mode === "link" && (
                <Field label="The host's ticket page" wide>
                  <input
                    type='url'
                    className={ui.input}
                    value={f.href}
                    onChange={(e) => set("href", e.target.value)}
                    placeholder='https://'
                  />
                </Field>
              )}
              {f.mode === "tickets" && (
                <Field
                  label='Spots'
                  hint='How many tickets there are. The page shows Sold out after that.'
                >
                  <input
                    className={ui.input}
                    inputMode='numeric'
                    value={f.spots}
                    onChange={(e) =>
                      set("spots", e.target.value.replace(/\D/g, "").slice(0, 3))
                    }
                  />
                </Field>
              )}
              <Field
                label={f.mode === "tickets" ? "Ticket price" : "Price (optional)"}
                hint={
                  f.mode === "tickets"
                    ? "Per ticket, e.g. 35. Leave empty for a free event: people save a spot without a card."
                    : "e.g. 35, or Free."
                }
              >
                <span className={ui.prefix}>
                  <span>$</span>
                  <input
                    className={ui.input}
                    value={f.price}
                    onChange={(e) => set("price", e.target.value)}
                  />
                </span>
              </Field>
              <Field
                label='Note under the price (optional)'
                hint='e.g. Tickets are sold by the host on Sweatpals.'
              >
                <input
                  className={ui.input}
                  value={f.ticketNote}
                  onChange={(e) => set("ticketNote", e.target.value)}
                />
              </Field>
            </div>

            {error && (
              <p className={styles.formError} role='alert'>
                {error}
              </p>
            )}

            <div className={ui.formFoot}>
              <button
                type='button'
                className={ui.btn}
                disabled={saving !== null}
                onClick={() => save(true)}
              >
                {saving === "publish"
                  ? "Saving…"
                  : wasLive
                    ? "Save changes"
                    : "Publish"}
              </button>
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost}`}
                disabled={saving !== null}
                onClick={() => save(false)}
              >
                {saving === "draft"
                  ? "Saving…"
                  : wasLive
                    ? "Take off the site"
                    : "Save as a draft"}
              </button>
            </div>
            <p className={ui.hint}>
              {wasLive
                ? "This event is on the site now."
                : "Drafts are only seen here, in the admin."}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
