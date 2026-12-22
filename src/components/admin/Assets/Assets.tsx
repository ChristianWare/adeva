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
  WORDS,
  rgbOf,
  type LogoColor,
  type LogoKind,
  type PhotoSize,
} from "@/lib/admin/assets";
import { CONTACT } from "@/lib/contact";
import { SERVICE_PILLS } from "@/lib/services";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import { IconCheck, IconDownload } from "../icons";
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
 *  sizes), logo, colours, fonts, the words to use in posts and a QR code to
 *  the booking page, all to download or copy. */
export default function Assets() {
  const site = useSite();
  const origin = useOrigin();
  const host = origin.replace(/^https?:\/\//, "");
  const bookUrl = origin ? `${origin}/book` : "";

  const words = [
    { label: "Business name", text: "Adeva4Wellness" },
    { label: "Website", text: host },
    { label: "Booking link", text: bookUrl },
    { label: "Text line", text: `Text ${site.phone} (texts only)` },
    { label: "Email", text: site.email },
    { label: "Where", text: site.area },
    {
      label: "Services",
      text: SERVICE_PILLS.map((s) => s.label).join(" · "),
    },
  ];

  return (
    <div className={ui.stack}>
      <PageHead
        title='Brand assets'
        sub='Photos, the logo, colours, fonts and the words to use, ready for posts and flyers.'
      />

      {/* ── Photos ── */}
      <Card title='Photos'>
        <p className={`${ui.muted} ${styles.lead}`}>
          Each photo comes as the original, or cropped for an Instagram post (
          {PHOTO_SIZES.post.note}) or story ({PHOTO_SIZES.story.note}). The crop
          keeps the most important part of the photo, usually a face. The photos
          of children and of the Balencia studio aren&apos;t here.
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
                      kind === "full" ? styles.logoFull : styles.logoLotus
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

      {/* ── Colours ── */}
      <Card title='Colours'>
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

      {/* ── Words ── */}
      <Card title='Words for posts'>
        <p className={`${ui.muted} ${styles.lead}`}>
          The same details and wording as the website, ready to copy.
        </p>
        <ul className={styles.words}>
          {words.map((w) => (
            <li key={w.label} className={styles.word}>
              <div className={styles.wordText}>
                <p className={ui.hint}>{w.label}</p>
                <p className={styles.wordValue}>{w.text || "…"}</p>
              </div>
              {w.text && <Copy text={w.text} />}
            </li>
          ))}
          {CONTACT.social.map((s) => (
            <li key={s.key} className={styles.word}>
              <div className={styles.wordText}>
                <p className={ui.hint}>{s.label}</p>
                <p className={styles.wordValue}>{s.href}</p>
              </div>
              <Copy text={s.href} />
            </li>
          ))}
        </ul>

        <div className={styles.rules}>
          <h3 className={styles.groupTitle}>On every post about sessions</h3>
          <div className={styles.word}>
            <div className={styles.wordText}>
              <p className={ui.hint}>The short line</p>
              <p className={styles.wordValue}>{WORDS.short}</p>
            </div>
            <Copy text={WORDS.short} />
          </div>
          <div className={styles.word}>
            <div className={styles.wordText}>
              <p className={ui.hint}>The full disclaimer, as on the site</p>
              <p className={styles.wordValue}>{WORDS.disclaimer}</p>
            </div>
            <Copy text={WORDS.disclaimer} />
          </div>
          <p className={`${ui.muted} ${styles.avoid}`}>
            <span className={ui.strong}>Words to leave out:</span>{" "}
            {WORDS.avoid.join(", ")}. Say what a session is like, and how
            clients describe feeling, instead of what it fixes. The phone number
            is for texts only, so write &ldquo;Text&rdquo;, not
            &ldquo;Call&rdquo;.
          </p>
        </div>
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
