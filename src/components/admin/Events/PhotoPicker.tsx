"use client";

import Image from "next/image";
import { useRef, useState, type DragEvent } from "react";
import {
  EVENT_PHOTOS,
  MAX_PHOTOS,
  isUploadedPhoto,
} from "@/lib/eventPhotos";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

/** An event's photos: upload your own (drag them in, or press Upload),
 *  or pick from the site's photos. Up to 5 in all; the first is the
 *  cover. Uploads go straight from the browser to Cloudinary. */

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

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    add([...e.dataTransfer.files]);
  };

  const tile = (src: string, alt: string, mine: boolean) => {
    const at = photos.indexOf(src);
    return (
      <button
        key={src}
        type='button'
        className={`${styles.photoPick} ${at >= 0 ? styles.photoOn : ""}`}
        aria-pressed={at >= 0}
        aria-label={alt}
        onClick={() => toggle(src)}
      >
        <Image src={src} alt='' fill sizes='120px' />
        {at >= 0 && (
          <span className={styles.photoNum}>{at === 0 ? "Cover" : at + 1}</span>
        )}
        {mine && <span className={styles.photoMine}>Yours</span>}
      </button>
    );
  };

  return (
    <div>
      <p className={ui.muted}>
        Upload your own or pick from the site&apos;s photos, up to {MAX_PHOTOS}{" "}
        in all. The first one is the cover.{" "}
        {photos.length === 0 && "None picked: the first site photo is used."}
      </p>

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

      {uploads.length > 0 && (
        <>
          <p className={`${ui.label} ${styles.photoHead}`}>Your photos</p>
          <div className={styles.photoGrid} role='group' aria-label='Your photos'>
            {uploads.map((src, i) => tile(src, `Your photo ${i + 1}`, true))}
          </div>
        </>
      )}

      <p className={`${ui.label} ${styles.photoHead}`}>Site photos</p>
      <div className={styles.photoGrid} role='group' aria-label='Site photos'>
        {EVENT_PHOTOS.map((p) => tile(p.src, p.alt, false))}
      </div>
    </div>
  );
}
