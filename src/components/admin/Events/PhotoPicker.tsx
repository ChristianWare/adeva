"use client";

import Image from "next/image";
import {
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  EVENT_PHOTOS,
  MAX_PHOTOS,
  isUploadedPhoto,
} from "@/lib/eventPhotos";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

/** An event's photos: upload your own (drag them in, or press Upload),
 *  or pick from the site's photos. Up to 5 in all; the first is the
 *  cover. The chosen ones sit in their own row, where dragging them
 *  (press and hold first on a phone) or the arrow keys change the order,
 *  and the red ✕ on each takes it off.
 *  Uploads go straight from the browser to Cloudinary. */

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_MB = 10;

type Ticket = {
  url: string;
  apiKey: string;
  folder: string;
  timestamp: number;
  allowed_formats: string;
  signature: string;
};

type Job = { id: number; name: string; progress: number; error?: string };

/** The photo being dragged: where the pointer is, and where on the
 *  photo it was picked up. */
type Drag = { src: string; x: number; y: number; w: number; h: number; dx: number; dy: number };

/** How long a finger rests on a photo before it can be dragged, so the
 *  page still scrolls when someone swipes across the photos. */
const HOLD_MS = 300;

/** A copy of list with item moved to index to. */
const moveTo = (list: string[], item: string, to: number) => {
  const next = list.filter((x) => x !== item);
  next.splice(to, 0, item);
  return next;
};

/** Cloudinary's link to the photo, sized for the web: at most 2400px wide,
 *  in the best format and quality for each browser. */
const webUrl = (secureUrl: string) =>
  secureUrl.replace("/image/upload/", "/image/upload/c_limit,w_2400,f_auto,q_auto/");

/** Sends one file to Cloudinary, reporting progress. Resolves to its link. */
function send(file: File, t: Ticket, onProgress: (n: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", t.apiKey);
    form.append("timestamp", String(t.timestamp));
    form.append("folder", t.folder);
    form.append("allowed_formats", t.allowed_formats);
    form.append("signature", t.signature);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", t.url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (xhr.status < 300 && data.secure_url) resolve(webUrl(data.secure_url));
        else reject(new Error(data.error?.message ?? "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Couldn't reach Cloudinary"));
    xhr.send(form);
  });
}

export default function PhotoPicker({
  photos,
  onChange,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  // Photos uploaded for this event, kept here so one taken off can be
  // picked again.
  const [uploads, setUploads] = useState<string[]>(() =>
    photos.filter((p) => isUploadedPhoto(p)),
  );
  const [jobs, setJobs] = useState<Job[]>([]);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // The latest photos, for uploads that finish after other changes.
  const current = useRef(photos);
  current.current = photos;
  const [drag, setDrag] = useState<Drag | null>(null);
  // The chosen photos on screen, to find the one under the pointer.
  const tiles = useRef(new Map<string, HTMLDivElement>());

  const busy = jobs.some((j) => !j.error);
  const room = MAX_PHOTOS - photos.length - jobs.filter((j) => !j.error).length;

  const toggle = (src: string) => {
    if (photos.includes(src)) onChange(photos.filter((p) => p !== src));
    else if (photos.length < MAX_PHOTOS) onChange([...photos, src]);
    else setNote(`An event can have ${MAX_PHOTOS} photos. Take one off to add another.`);
  };

  const add = async (files: File[]) => {
    setNote(null);
    if (!files.length) return;
    const problems: string[] = [];
    const ok = files.filter((f) => {
      const typeOk =
        TYPES.includes(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name);
      if (!typeOk) problems.push(`${f.name} isn't a photo (JPG, PNG, WebP or HEIC).`);
      else if (f.size > MAX_MB * 1024 * 1024)
        problems.push(`${f.name} is over ${MAX_MB} MB.`);
      return typeOk && f.size <= MAX_MB * 1024 * 1024;
    });
    const taking = ok.slice(0, Math.max(0, room));
    if (ok.length > taking.length) {
      problems.push(
        `An event can have ${MAX_PHOTOS} photos, so ${ok.length - taking.length} ${ok.length - taking.length === 1 ? "wasn't" : "weren't"} added.`,
      );
    }
    if (problems.length) setNote(problems.join(" "));
    if (!taking.length) return;

    const res = await fetch("/api/admin/uploads", { method: "POST" }).catch(() => null);
    const ticket = (await res?.json().catch(() => null)) as
      | (Ticket & { error?: string })
      | null;
    if (!res?.ok || !ticket?.signature) {
      setNote(ticket?.error ?? "Couldn't start the upload. Try again.");
      return;
    }

    await Promise.all(
      taking.map(async (file) => {
        const id = ++seq.current;
        setJobs((j) => [...j, { id, name: file.name, progress: 0 }]);
        try {
          const src = await send(file, ticket, (n) =>
            setJobs((j) => j.map((x) => (x.id === id ? { ...x, progress: n } : x))),
          );
          setUploads((u) => [...u, src]);
          if (current.current.length < MAX_PHOTOS) {
            current.current = [...current.current, src];
            onChange(current.current);
          }
          setJobs((j) => j.filter((x) => x.id !== id));
        } catch (error) {
          setJobs((j) =>
            j.map((x) =>
              x.id === id
                ? { ...x, error: error instanceof Error ? error.message : "Upload failed" }
                : x,
            ),
          );
        }
      }),
    );
  };

  const reorder = (next: string[]) => {
    current.current = next;
    onChange(next);
  };

  /** Starts watching a press on a chosen photo. With a mouse, moving it a
   *  few pixels starts the drag; with a finger, holding it still does. */
  const press = (e: ReactPointerEvent<HTMLDivElement>, src: string) => {
    // The ✕ takes the photo off; it never starts a drag.
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-remove]")) return;
    const el = e.currentTarget;
    const start = { x: e.clientX, y: e.clientY };
    const touch = e.pointerType !== "mouse";
    let active = false;

    const begin = (x: number, y: number) => {
      active = true;
      const r = el.getBoundingClientRect();
      setDrag({ src, x, y, w: r.width, h: r.height, dx: start.x - r.left, dy: start.y - r.top });
      if (touch) navigator.vibrate?.(10);
    };
    const hold = touch ? window.setTimeout(() => begin(start.x, start.y), HOLD_MS) : 0;

    const move = (ev: PointerEvent) => {
      if (!active) {
        const far = Math.hypot(ev.clientX - start.x, ev.clientY - start.y);
        // A finger moving before the hold is scrolling the page.
        if (touch) {
          if (far > 8) end();
          return;
        }
        if (far < 5) return;
        begin(ev.clientX, ev.clientY);
      }
      setDrag((d) => d && { ...d, x: ev.clientX, y: ev.clientY });
      for (const [other, tile] of tiles.current) {
        if (other === src) continue;
        const r = tile.getBoundingClientRect();
        const over =
          ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        if (!over) continue;
        const to = current.current.indexOf(other);
        if (to >= 0) reorder(moveTo(current.current, src, to));
        break;
      }
    };
    // Once a photo is held, the finger moves it instead of the page.
    const noScroll = (ev: TouchEvent) => {
      if (active) ev.preventDefault();
    };
    const end = () => {
      window.clearTimeout(hold);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("touchmove", noScroll);
      setDrag(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("touchmove", noScroll, { passive: false });
  };

  /** Arrow keys move the focused photo one place. */
  const nudge = (e: KeyboardEvent<HTMLDivElement>, src: string) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      toggle(src);
      return;
    }
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = photos.indexOf(src);
    const to = at + step;
    if (to < 0 || to >= photos.length) return;
    reorder(moveTo(photos, src, to));
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    add([...e.dataTransfer.files]);
  };

  const altOf = (src: string) =>
    EVENT_PHOTOS.find((p) => p.src === src)?.alt ??
    `Your photo ${uploads.indexOf(src) + 1}`;

  /** A chosen photo: drag it to change the order, or press its ✕ to
   *  take it off. */
  const chosen = (src: string, at: number) => (
    <div
      key={src}
      ref={(el) => {
        if (el) tiles.current.set(src, el);
        else tiles.current.delete(src);
      }}
      role='listitem'
      tabIndex={0}
      className={`${styles.photoPick} ${styles.photoOn} ${styles.photoMove} ${
        drag?.src === src ? styles.photoHeld : ""
      }`}
      aria-label={`${altOf(src)}, ${at === 0 ? "cover" : `photo ${at + 1}`} of ${photos.length}`}
      aria-describedby='photo-order-help'
      onPointerDown={(e) => press(e, src)}
      onKeyDown={(e) => nudge(e, src)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Image src={src} alt='' fill sizes='120px' draggable={false} />
      <span className={styles.photoNum}>{at === 0 ? "Cover" : at + 1}</span>
      {isUploadedPhoto(src) && <span className={styles.photoMine}>Yours</span>}
      <button
        type='button'
        className={styles.photoRemove}
        data-remove
        aria-label={`Take off ${altOf(src)}`}
        onClick={() => toggle(src)}
      >
        <svg viewBox='0 0 12 12' aria-hidden>
          <path d='M3 3l6 6M9 3l-6 6' />
        </svg>
      </button>
    </div>
  );

  /** A photo that isn't chosen yet: tap it to add it. */
  const pick = (src: string, alt: string, mine: boolean) => (
    <button
      key={src}
      type='button'
      className={styles.photoPick}
      aria-pressed={false}
      aria-label={alt}
      onClick={() => toggle(src)}
    >
      <Image src={src} alt='' fill sizes='120px' />
      {mine && <span className={styles.photoMine}>Yours</span>}
    </button>
  );

  const otherUploads = uploads.filter((u) => !photos.includes(u));
  const otherSite = EVENT_PHOTOS.filter((p) => !photos.includes(p.src));

  return (
    <div>
      <div className={styles.photoTips}>
        <p>
          <strong>{MAX_PHOTOS} different photos are recommended.</strong> The
          top of the event&apos;s page always shows {MAX_PHOTOS}, so with
          fewer they repeat: if you add only one, that same photo shows{" "}
          {MAX_PHOTOS} times.
        </p>
        <p>
          A suggestion: photos without words on them work best. Flyers and
          graphics with text get cropped to fit and are hard to read.
        </p>
        <p>
          Upload your own or pick from the site&apos;s photos. The first one
          is the cover.{" "}
          {photos.length === 0 && "None picked: the first site photo is used."}
        </p>
      </div>

      <div
        className={`${styles.drop} ${over ? styles.dropOver : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        data-testid='photo-drop'
      >
        <span>Drag photos here</span>
        <small>
          JPG, PNG, WebP or iPhone photos, up to {MAX_MB} MB each ·{" "}
          {Math.max(0, room)} of {MAX_PHOTOS} left
        </small>
        <button
          type='button'
          className={`${ui.btn} ${ui.ghost} ${ui.small}`}
          onClick={() => input.current?.click()}
          disabled={room <= 0}
        >
          Upload photos
        </button>
        <input
          ref={input}
          type='file'
          accept='image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'
          multiple
          hidden
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>

      {jobs.length > 0 && (
        <ul className={styles.jobs} aria-live='polite'>
          {jobs.map((j) => (
            <li key={j.id} className={j.error ? styles.jobError : undefined}>
              <span>{j.name}</span>
              {j.error ? (
                <span>
                  {j.error}{" "}
                  <button
                    type='button'
                    className={styles.jobClear}
                    onClick={() => setJobs((x) => x.filter((y) => y.id !== j.id))}
                  >
                    Dismiss
                  </button>
                </span>
              ) : (
                <span className={styles.bar} aria-label={`${j.progress}%`}>
                  <i style={{ width: `${j.progress}%` }} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {busy && <p className={ui.hint}>Uploading… you can keep filling in the form.</p>}
      {note && (
        <p className={styles.formError} role='alert'>
          {note}
        </p>
      )}

      {photos.length > 0 && (
        <>
          <p className={`${ui.label} ${styles.photoHead}`}>Event photos</p>
          <p className={ui.hint} id='photo-order-help'>
            Drag to change the order (on a phone, press and hold first). The
            red ✕ takes a photo off.
          </p>
          <div className={styles.photoGrid} role='list' aria-label='Event photos'>
            {photos.map((src, at) => chosen(src, at))}
          </div>
        </>
      )}

      {otherUploads.length > 0 && (
        <>
          <p className={`${ui.label} ${styles.photoHead}`}>Your photos</p>
          <div className={styles.photoGrid} role='group' aria-label='Your photos'>
            {otherUploads.map((src) => pick(src, altOf(src), true))}
          </div>
        </>
      )}

      {otherSite.length > 0 && (
        <>
          <p className={`${ui.label} ${styles.photoHead}`}>Site photos</p>
          <div className={styles.photoGrid} role='group' aria-label='Site photos'>
            {otherSite.map((p) => pick(p.src, p.alt, false))}
          </div>
        </>
      )}

      {drag && (
        <div
          className={styles.photoGhost}
          style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w, height: drag.h }}
          aria-hidden
        >
          <Image src={drag.src} alt='' fill sizes='120px' draggable={false} />
        </div>
      )}
    </div>
  );
}
