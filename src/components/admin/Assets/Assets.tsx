"use client";

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import {
  COLORS,
  FONTS,
  LOGO_COLORS,
  LOGO_KINDS,
  PHOTO_GROUPS,
  PHOTO_SIZES,
  eventPhotoUrl,
  rgbOf,
  type LogoColor,
  type LogoKind,
  type PhotoSize,
} from "@/lib/admin/assets";
import { isUploadedPhoto } from "@/lib/eventPhotos";
import { IconCheck, IconDownload } from "../icons";
import { useAdmin } from "../store";
import { Card, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Assets.module.css";

/** This site's address (https://adeva4wellness.com), read in the browser. */
const noop = () => () => {};
const useOrigin = () =>
  useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => "",
  );

/** A button that copies text, and says Copied for a moment. */
function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type='button'
      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* The browser said no: nothing copied, nothing to show. */
        }
      }}
    >
      {done ? (
        <>
          <IconCheck /> Copied
        </>
      ) : (
        label
      )}
    </button>
  );
}

function Download({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} download className={`${ui.btn} ${ui.ghost} ${ui.small}`}>
      <IconDownload /> {children}
    </a>
  );
}

const photoHref = (file: string, size: PhotoSize) =>
  `/api/admin/assets/photo?file=${encodeURIComponent(file)}&size=${size}`;

const logoHref = (kind: LogoKind, color: LogoColor, format: "png" | "svg") =>
  `/api/admin/assets/logo?kind=${kind}&color=${color}&format=${format}`;

/** Admin > Brand assets: the site's photos (with ready-made post and story
 *  sizes), the photos uploaded to events, the logo, colors, fonts and a QR
 *  code to the booking page, to download or copy. */
export default function Assets() {
  const admin = useAdmin();
  const origin = useOrigin();
  const bookUrl = origin ? `${origin}/book` : "";

  // Events added in the admin (not in Trash) with photos she uploaded,
  // newest first
  const eventPhotos = admin.events
    .filter((e) => e.saved && !e.deletedAt)
    .map((e) => ({
      event: e,
      photos: e.photos.filter((p) => isUploadedPhoto(p.src)),
    }))
    .filter((x) => x.photos.length > 0)
    .sort((a, b) => b.event.start.localeCompare(a.event.start));

  return (
    <div className={ui.stack}>
      <PageHead
        title='Brand assets'
        sub='Photos, the logo, colors, fonts and a QR code, ready for posts and flyers.'
      />

      {/* ── Photos ── */}
      <Card title='Photos'>
        <p className={`${ui.muted} ${styles.lead}`}>
          Each photo comes as the original, or cropped for an Instagram post (
          {PHOTO_SIZES.post.note}) or story ({PHOTO_SIZES.story.note}). The crop
          keeps the most important part of the photo, usually a face.
        </p>
        {PHOTO_GROUPS.map((group) => (
          <section key={group.name} className={styles.group}>
            <h3 className={styles.groupTitle}>
              {group.name}{" "}
              <span className={styles.groupCount}>{group.photos.length}</span>
            </h3>
            {group.note && <p className={ui.hint}>{group.note}</p>}
            <ul className={styles.photos}>
              {group.photos.map((p) => (
                <li key={p.file} className={styles.photo}>
                  <a
                    href={`/images/${p.file}`}
                    target='_blank'
                    rel='noreferrer'
                    className={styles.thumb}
                    aria-label={`Open ${p.label} full size`}
                  >
                    <Image
                      src={`/images/${p.file}`}
                      alt={p.label}
                      fill
                      sizes='(max-width: 568px) 50vw, (max-width: 968px) 33vw, 220px'
                      className={styles.thumbImg}
                    />
                  </a>
                  <p className={styles.photoLabel}>{p.label}</p>
                  <div className={styles.photoBtns}>
                    <Download href={`/images/${p.file}`}>Original</Download>
                    <Download href={photoHref(p.file, "post")}>Post</Download>
                    <Download href={photoHref(p.file, "story")}>Story</Download>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Card>

      {/* ── Event photos ── */}
      <Card title='Event photos'>
        <p className={`${ui.muted} ${styles.lead}`}>
          The photos you uploaded to your events, newest event first. The same
          sizes as above.
        </p>
        {!admin.ready ? (
          <p className={ui.muted}>Loading your events…</p>
        ) : eventPhotos.length === 0 ? (
          <p className={ui.muted}>
            No uploaded photos yet. Photos you upload when you add or change an
            event show up here.
          </p>
        ) : (
          eventPhotos.map(({ event, photos }) => (
            <section key={event.id} className={styles.group}>
              <h3 className={styles.groupTitle}>
                {event.title}{" "}
                <span className={styles.groupCount}>{photos.length}</span>
              </h3>
              <p className={ui.hint}>
                {event.longDate}
                {event.draft ? " · Draft" : ""}
              </p>
              <ul className={styles.photos}>
                {photos.map((p, i) => {
                  const name = `adeva4wellness-${event.id}-${i + 1}`;
                  return (
                    <li key={p.src} className={styles.photo}>
                      <a
                        href={p.src}
                        target='_blank'
                        rel='noreferrer'
                        className={styles.thumb}
                        aria-label={`Open photo ${i + 1} full size`}
                      >
                        <Image
                          src={p.src}
                          alt={p.alt}
                          fill
                          sizes='(max-width: 568px) 50vw, (max-width: 968px) 33vw, 220px'
                          className={styles.thumbImg}
                        />
                      </a>
                      <p className={styles.photoLabel}>Photo {i + 1}</p>
                      <div className={styles.photoBtns}>
                        <Download href={eventPhotoUrl(p.src, "original", name)}>
                          Original
                        </Download>
                        <Download
                          href={eventPhotoUrl(p.src, "post", `${name}-post`)}
                        >
                          Post
                        </Download>
                        <Download
                          href={eventPhotoUrl(p.src, "story", `${name}-story`)}
                        >
                          Story
                        </Download>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </Card>

      {/* ── Logo ── */}
      <Card title='Logo'>
        <p className={`${ui.muted} ${styles.lead}`}>
          PNG for posts and Canva (a clear background, large enough for print).
          SVG for a printer or designer: it stays sharp at any size.
        </p>
        <ul className={styles.logos}>
          {(Object.keys(LOGO_KINDS) as LogoKind[]).flatMap((kind) =>
            (Object.keys(LOGO_COLORS) as LogoColor[]).map((color) => (
              <li key={`${kind}-${color}`} className={styles.logo}>
                <div
                  className={`${styles.logoPreview} ${color === "white" ? styles.onDark : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoHref(kind, color, "svg")}
                    alt={`${LOGO_KINDS[kind].label} in ${LOGO_COLORS[color].label}`}
                    className={
                      kind === "full"
                        ? styles.logoFull
                        : kind === "stacked"
                          ? styles.logoStacked
                          : styles.logoLotus
                    }
                  />
                </div>
                <p className={styles.photoLabel}>
                  {LOGO_KINDS[kind].label}, {LOGO_COLORS[color].label}
                </p>
                <div className={styles.photoBtns}>
                  <Download href={logoHref(kind, color, "png")}>PNG</Download>
                  <Download href={logoHref(kind, color, "svg")}>SVG</Download>
                </div>
              </li>
            )),
          )}
        </ul>
      </Card>

      {/* ── Colors ── */}
      <Card title='Colors'>
        <p className={`${ui.muted} ${styles.lead}`}>
          Tap Copy and paste the code into Canva (or any app) to match the site
          exactly.
        </p>
        <ul className={styles.colors}>
          {COLORS.map((c) => (
            <li key={c.hex} className={styles.color}>
              <span
                className={styles.swatch}
                style={{ backgroundColor: c.hex }}
                aria-hidden='true'
              />
              <div className={styles.colorText}>
                <p className={ui.strong}>{c.name}</p>
                <p className={styles.code}>
                  {c.hex.toUpperCase()} · RGB {rgbOf(c.hex)}
                </p>
                <p className={ui.hint}>{c.use}</p>
              </div>
              <Copy text={c.hex.toUpperCase()} />
            </li>
          ))}
        </ul>
      </Card>

      {/* ── Fonts ── */}
      <Card title='Fonts'>
        <p className={`${ui.muted} ${styles.lead}`}>
          Download a font, then add it in Canva under Brand Kit, Fonts, Upload a
          font (Canva Pro), or install it on your computer by opening the file.
        </p>
        <ul className={styles.fonts}>
          {FONTS.map((f) => (
            <li key={f.name} className={styles.font}>
              <p
                className={styles.fontSample}
                style={{ fontFamily: `var(${f.cssVar}), serif` }}
              >
                {f.name}
              </p>
              <p
                className={styles.fontLine}
                style={{ fontFamily: `var(${f.cssVar}), serif` }}
              >
                Gentle support for your body and mind.
              </p>
              <p className={ui.hint}>
                {f.use}. {f.license}.
              </p>
              <div className={styles.photoBtns}>
                {f.files.map((file) => (
                  <Download key={file.path} href={file.path}>
                    {file.label}
                  </Download>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {/* ── QR code ── */}
      <Card title='QR code to book'>
        <div className={styles.qr}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src='/api/admin/assets/qr?format=svg'
            alt='QR code to the booking page'
            className={styles.qrImg}
          />
          <div className={styles.qrText}>
            <p className={ui.muted}>
              Scanning it opens the booking page
              {bookUrl ? (
                <>
                  : <span className={ui.strong}>{bookUrl}</span>
                </>
              ) : null}
              . For flyers, event tables, business cards and stories.
            </p>
            <div className={styles.photoBtns}>
              <Download href='/api/admin/assets/qr?format=png'>
                QR code (PNG)
              </Download>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
