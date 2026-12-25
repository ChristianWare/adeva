"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  BLANK_EVENT,
  checkEvent,
  type EventField,
  type EventInput,
} from "@/lib/eventInput";
import { locate, placesKey } from "@/lib/googlePlaces";
import { todayAZ } from "@/lib/bookingTimes";
import { EVENT_KINDS, type EventKind } from "@/lib/events";
import type { AdminEvent } from "@/lib/admin/data";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import InTrash from "../Trash/InTrash";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";
import AddressField from "../AddressField/AddressField";
import DateField from "../DateField/DateField";
import EventCodes, { saveNewCodes, type NewEventCode } from "./EventCodes";
import ItemHistory from "../History/ItemHistory";
import ListItems from "./ListItems";
import PhotoPicker from "./PhotoPicker";
import RichEditor, { ClaimNote } from "../RichEditor/RichEditor";
import { AttentionMark, AttentionNote } from "../Attention/Attention";
import { issuesOfInput, type EventSection } from "@/lib/eventIssues";
import { claimWords } from "@/lib/richText";
import TimeField from "../TimeField/TimeField";

/** Add an event, or change one added here before. Saved as a draft or
 *  published: published events show on the home page (the next four) and
 *  on the Events page. */
export default function EventForm({
  id,
  initial,
  saved,
  trashed,
}: {
  /** Set when changing a saved event. */
  id?: string;
  initial?: EventInput;
  /** The saved event being edited, for Delete. */
  saved?: AdminEvent;
  /** The event, when it's in Trash: shown as it was, with nothing to
   *  change. */
  trashed?: AdminEvent;
}) {
  const admin = useAdmin();
  const router = useRouter();
  const [f, setF] = useState<EventInput>(initial ?? BLANK_EVENT);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Discount codes typed on a new event: saved once the event is.
  const [newCodes, setNewCodes] = useState<NewEventCode[]>([]);
  // Fields marked red after a save that needed them. Each clears as it's
  // changed.
  const [bad, setBad] = useState<ReadonlySet<EventField>>(new Set());
  // A save was tried: from then on a new event shows what it's missing.
  const [tried, setTried] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const red = (k: EventField) => bad.has(k) || undefined;

  const unmark = (...keys: EventField[]) =>
    setBad((prev) => {
      if (!keys.some((k) => prev.has(k))) return prev;
      const next = new Set(prev);
      for (const k of keys) next.delete(k);
      return next;
    });

  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setError(null);
    // A new start can move the end, so it clears both.
    unmark(k, ...(k === "from" ? (["to"] as EventField[]) : []));
  };

  /** Marks fields red and brings the first one into view. */
  const mark = (fields: EventField[]) => {
    setBad(new Set(fields));
    window.requestAnimationFrame(() => {
      const first = root.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!first) return;
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
    });
  };

  const save = async (publish: boolean) => {
    setTried(true);
    let input = { ...f, published: publish };
    const checked = checkEvent(input);
    if (!checked.ok) {
      setError(checked.error);
      mark(checked.fields);
      return;
    }
    setError(null);
    setBad(new Set());
    setSaving(publish ? "publish" : "draft");

    // An address typed by hand: find it on the map before saving. If
    // Google can't be reached, save anyway and the page shows a photo.
    if (input.lat === null && placesKey()) {
      try {
        const spot = await locate(input.address);
        if (!spot) {
          setSaving(null);
          setError(
            "Google Maps couldn't find that address. Pick it from the suggestions, or check the spelling.",
          );
          mark(["address"]);
          return;
        }
        input = { ...input, lat: spot.lat, lng: spot.lng };
        setF((prev) => ({ ...prev, lat: spot.lat, lng: spot.lng }));
      } catch (error) {
        console.warn("[address lookup]", error);
      }
    }
    const result = await admin.saveEvent({ ...checked.event, lat: input.lat, lng: input.lng }, id);
    setSaving(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (newCodes.length && result.id) {
      const failed = await saveNewCodes(newCodes, result.id, input.title);
      setNewCodes([]);
      if (failed.length) {
        admin.toast(
          `The event saved, but not every code did. ${failed.join(". ")}.`,
          "error",
        );
      }
    }
    router.push("/admin/events");
  };

  const editing = Boolean(id);
  // Delete: the "Are you sure?" card, then back to Events.
  const [askDelete, setAskDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const changedSinceSave =
    Boolean(initial) && JSON.stringify(f) !== JSON.stringify(initial);
  const remove = async () => {
    if (!saved) return;
    setDeleting(true);
    setDeleteError("");
    const done = await admin.trash({ events: [saved.id] });
    setDeleting(false);
    if (!done.ok) {
      setDeleteError(done.error);
      return;
    }
    setAskDelete(false);
    router.push("/admin/events");
  };
  // The site's wording rule, as a reminder under the short description
  // (the editor shows its own).
  const summaryClaims = claimWords(`${f.title} ${f.summary}`);
  // What each section still needs: a red mark on its title, and the
  // reasons under it. A brand-new event isn't marked until it's saved
  // once or a save was tried, so an empty form doesn't open covered in red.
  const showIssues = !trashed && (editing || tried);
  const issues = showIssues ? issuesOfInput(f) : [];
  const issuesFor = (section: EventSection) =>
    issues.filter((x) => x.section === section).map((x) => x.text);
  const sectionMark = (section: EventSection) =>
    issuesFor(section).length ? (
      <AttentionMark label='This section needs attention' />
    ) : undefined;
  // New events start today or later; a past event keeps its own date.
  const today = todayAZ();
  const wasLive = Boolean(initial?.published);

  return (
    <div ref={root}>
      <PageHead
        title={
          trashed ? trashed.title : editing ? "Edit event" : "Add an event"
        }
        note={trashed ? "(Currently in trash)" : undefined}
        sub={
          trashed
            ? trashed.longDate
            : "Published events go on the home page (the next four) and the Events page."
        }
        back={
          trashed
            ? { href: "/admin/trash", text: "Trash" }
            : { href: "/admin/events", text: "Events" }
        }
      />

      {trashed?.deletedAt && (
        <div style={{ marginBottom: "2rem" }}>
          <InTrash
            what='event'
            name={trashed.title}
            deletedAt={trashed.deletedAt}
            ids={{ events: [trashed.id] }}
            restoreNote='It comes back as a draft, so it isn’t on the site until you publish it.'
            forGoodNote={
              (trashed.sold ?? 0) > 0 ? (
                <p>Its list of who&apos;s coming goes with it.</p>
              ) : null
            }
          />
        </div>
      )}

      <fieldset disabled={Boolean(trashed)} className={styles.plain}>
      <div className={ui.cols}>
        <div className={ui.stack}>
          <Card
            title='The basics'
            mark={sectionMark("basics")}
          >
            <AttentionNote
              items={issuesFor("basics")}
              className={styles.sectionNote}
            />
            <div className={`${ui.fields} ${styles.roomy}`}>
              <Field label='Title' wide>
                <input
                  className={ui.input}
                  value={f.title}
                  aria-invalid={red("title")}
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
                invalid={bad.has("day")}
                min={initial?.day && initial.day < today ? initial.day : today}
              />
              <TimeField
                label='Starts'
                value={f.from}
                invalid={bad.has("from")}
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
                invalid={bad.has("to")}
                onChange={(t) => set("to", t)}
              />
              <Field label='Place'>
                <input
                  className={ui.input}
                  value={f.venue}
                  aria-invalid={red("venue")}
                  onChange={(e) => set("venue", e.target.value)}
                  placeholder='Balencia Wellness Studio, Scottsdale'
                />
              </Field>
              <AddressField
                label='Address'
                hint='Pick it from the suggestions so the event page can show it on a map.'
                value={f.address}
                invalid={bad.has("address")}
                onChange={(address) => {
                  // Typing changes the address, so the old map spot goes.
                  setF((prev) => ({ ...prev, address, lat: null, lng: null }));
                  setError(null);
                  unmark("address");
                }}
                onPick={(place) => {
                  setF((prev) => ({ ...prev, lat: place.lat, lng: place.lng }));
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
                  aria-invalid={red("summary")}
                  onChange={(e) => set("summary", e.target.value)}
                />
              </Field>
              {summaryClaims.length > 0 && (
                <div className={ui.wide}>
                  <ClaimNote words={summaryClaims} />
                </div>
              )}
            </div>
          </Card>

          <Card title='About this event' mark={sectionMark("about")}>
            <AttentionNote
              items={issuesFor("about")}
              className={styles.sectionNote}
            />
            <div className={`${ui.fields} ${styles.roomy}`}>
              <RichEditor
                label='About this event'
                hideLabel
                hint="This is the main text of the event's own page, and it's needed to publish. Use the first box for headings, and the buttons for bold, lists and links. Pasting keeps headings and lists."
                invalid={bad.has("about")}
                value={f.about}
                onChange={(doc) => set("about", doc)}
                disabled={Boolean(trashed)}
              />
              <ListItems
                label="What you'll experience (optional)"
                hint='Short points, one per box. Each shows with a tick on the event page. Press Enter for the next one.'
                placeholder='Guided group movement'
                value={f.experience}
                onChange={(v) => set("experience", v)}
              />
            </div>
          </Card>

          <Card title='Photos' mark={sectionMark("photos")}>
            <AttentionNote
              items={issuesFor("photos")}
              className={styles.sectionNote}
            />
            <PhotoPicker
              photos={f.photos}
              onChange={(photos) => set("photos", photos)}
            />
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
                    onChange={() => {
                      set("mode", key);
                      unmark("spots", "price", "href");
                    }}
                  />
                  <span className={styles.modeTitle}>{t}</span>
                  <span className={styles.modeNote}>{n}</span>
                </label>
              ))}
            </div>

            <div
              className={`${ui.fields} ${styles.roomy}`}
              style={{ marginTop: "2.2rem" }}
            >
              {f.mode === "link" && (
                <Field label="The host's ticket page" wide>
                  <input
                    type='url'
                    className={ui.input}
                    value={f.href}
                    aria-invalid={red("href")}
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
                    aria-invalid={red("spots")}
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
                    aria-invalid={red("price")}
                    onChange={(e) => set("price", e.target.value)}
                  />
                </span>
              </Field>
              {f.mode === "tickets" && !trashed && (
                <EventCodes
                  eventId={id}
                  title={f.title}
                  price={f.price}
                  pending={newCodes}
                  onPending={setNewCodes}
                />
              )}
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

            {!trashed && (
            <>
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
            <br />
            <p className={ui.hint}>
              {wasLive
                ? "This event is on the site now."
                : "Drafts are only seen here, in the admin."}
            </p>
            </>
            )}
          </Card>

          {(saved ?? trashed) && (
            <ItemHistory area='event' id={(saved ?? trashed)!.id} />
          )}
        </div>
      </div>
      </fieldset>

      {/* At the very bottom, away from Save. */}
      {saved && !trashed && admin.canSeeHealth && (
        <div className={ui.deleteRow}>
          <button
            type='button'
            className={`${ui.btn} ${ui.danger}`}
            onClick={() => setAskDelete(true)}
          >
            Delete event
          </button>
        </div>
      )}

      {askDelete && saved && (
        <ConfirmDialog
          title='Move this event to Trash?'
          confirm='Move to Trash'
          busyText='Moving…'
          busy={deleting}
          error={deleteError}
          onConfirm={remove}
          onCancel={() => {
            setAskDelete(false);
            setDeleteError("");
          }}
        >
          <p>
            <strong>{saved.title}</strong> ({saved.longDate}) comes off the
            website and moves to Trash. You can restore it from Trash for 30
            days, as a draft, then it&apos;s deleted for good.
          </p>
          {saved.mode === "tickets" && (saved.sold ?? 0) > 0 ? (
            <p>
              <strong>
                {saved.sold} ticket{saved.sold === 1 ? " has" : "s have"} been
                sold.
              </strong>{" "}
              Their ticket payments stay in Payments. Nobody is emailed or
              refunded: refund them in Square, and let them know yourself.
            </p>
          ) : (
            <p>To keep it but hide it, take it off the site instead.</p>
          )}
          {changedSinceSave && (
            <p>Changes you haven&apos;t saved on this page are dropped.</p>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
