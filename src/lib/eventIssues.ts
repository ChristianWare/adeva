import type { AdminEvent } from "@/lib/admin/data";
import type { EventInput } from "@/lib/eventInput";
import { MAX_PHOTOS } from "@/lib/eventPhotos";
import { claimWords, docParagraphs } from "@/lib/richText";

/** What an event still needs before it's at its best: a missing part, too
 *  few photos, or a word the site leaves out. The admin shows a red mark
 *  on the event in the Events list, and on each section of its form that
 *  has one. These are reminders; what stops a save is in eventInput.ts. */

export type EventSection = "basics" | "about" | "photos";
export type EventIssue = { section: EventSection; text: string };

/** The parts of an event the checks read, however it's held. */
type Checked = {
  title: string;
  venue: string;
  address: string;
  summary: string;
  /** The words of "About this event", a paragraph each. */
  about: string[];
  /** Photos picked for it (not the stand-in shown when there are none). */
  photos: number;
};

const quoted = (words: string[]) =>
  words.map((w) => `“${w}”`).join(words.length === 2 ? " and " : ", ");

function check(e: Checked): EventIssue[] {
  const out: EventIssue[] = [];
  const add = (section: EventSection, text: string) =>
    out.push({ section, text });

  if (!e.title.trim()) add("basics", "It has no title.");
  if (!e.venue.trim()) add("basics", "It has no place.");
  if (!e.address.trim()) add("basics", "It has no address.");
  if (!e.summary.trim()) add("basics", "It has no short description.");
  const basicsWords = claimWords(`${e.title} ${e.summary}`);
  if (basicsWords.length) {
    add(
      "basics",
      `Check the wording: the title or short description has ${quoted(basicsWords)} in it.`,
    );
  }

  if (e.about.length === 0) {
    add("about", "About this event is empty.");
  } else {
    const words = claimWords(e.about.join(" "));
    if (words.length) {
      add("about", `Check the wording: it has ${quoted(words)} in it.`);
    }
  }

  if (e.photos === 0) {
    add(
      "photos",
      `No photos picked, so a stand-in shows. Add ${MAX_PHOTOS} of your own.`,
    );
  } else if (e.photos < MAX_PHOTOS) {
    const more = MAX_PHOTOS - e.photos;
    add(
      "photos",
      `Only ${e.photos} ${e.photos === 1 ? "photo" : "photos"}, so ${e.photos === 1 ? "it repeats" : "they repeat"} on the event's page. Add ${more} more.`,
    );
  }
  return out;
}

/** For the form, as it's being filled in. */
export const issuesOfInput = (f: EventInput) =>
  check({
    title: f.title,
    venue: f.venue,
    address: f.address,
    summary: f.summary,
    about: docParagraphs(f.about),
    photos: f.photos.length,
  });

/** For a saved event in the Events list. Events written into the site's
 *  code can't be changed in the admin, so they're never marked. */
export const issuesOfEvent = (e: AdminEvent) =>
  e.saved
    ? check({
        title: e.title,
        venue: e.venue,
        address: e.address,
        summary: e.summary,
        about: e.aboutDoc ? docParagraphs(e.aboutDoc) : (e.about ?? []),
        photos: e.photoCount ?? e.photos.length,
      })
    : [];
