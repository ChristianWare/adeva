"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { TOUR, helpFor } from "@/lib/admin/guide";
import { IconCheck, IconHelp, IconX } from "../icons";
import ui from "../ui.module.css";
import styles from "./Guide.module.css";

/** Help for the owner's login: a welcome tour on the first sign-in, a
 *  Help panel with tips for the page she's on (and the tour again), and
 *  the setup checklist on Today (SetupChecklist.tsx). Where the tour has
 *  got to and what she ticked off are saved on her login, so they follow
 *  her from laptop to phone. Support logins don't get any of it. */

type Guide = {
  /** Steps of the setup checklist she ticked off by hand. */
  setupDone: string[];
  tick: (step: string, done: boolean) => void;
  openHelp: () => void;
  startTour: () => void;
};

const Ctx = createContext<Guide | null>(null);

/** The help, or null for logins that don't get it. */
export const useGuide = () => useContext(Ctx);

const save = (body: object) =>
  fetch("/api/admin/guide", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null) as Promise<{ setupDone: string[] } | null>;

export function GuideProvider({
  owner,
  children,
}: {
  owner: boolean;
  children: ReactNode;
}) {
  const [setupDone, setSetupDone] = useState<string[]>([]);
  const [tourSeen, setTourSeen] = useState(true);
  const [step, setStep] = useState<number | null>(null);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (!owner) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetch("/api/admin/guide", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((got: { tourSeen: boolean; setupDone: string[] } | null) => {
        if (!live || !got) return;
        setSetupDone(got.setupDone);
        setTourSeen(got.tourSeen);
        // The first sign-in: start the tour once the page has settled.
        if (!got.tourSeen) timer = setTimeout(() => setStep(0), 700);
      })
      .catch(() => null);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [owner]);

  const tick = useCallback((id: string, done: boolean) => {
    // Shown at once, then saved; the saved list wins when it comes back.
    setSetupDone((list) =>
      done
        ? [...list.filter((s) => s !== id), id]
        : list.filter((s) => s !== id),
    );
    void save({ step: id, done }).then((got) => {
      if (got) setSetupDone(got.setupDone);
    });
  }, []);

  const endTour = useCallback(() => {
    setStep(null);
    if (!tourSeen) {
      setTourSeen(true);
      void save({ tourSeen: true });
    }
  }, [tourSeen]);

  const value: Guide = {
    setupDone,
    tick,
    openHelp: () => setHelp(true),
    startTour: () => {
      setHelp(false);
      setStep(0);
    },
  };

  if (!owner) return <>{children}</>;

  return (
    <Ctx.Provider value={value}>
      {children}
      {help && <HelpPanel onClose={() => setHelp(false)} />}
      {step !== null && (
        <Tour
          step={step}
          onStep={(n) =>
            n >= TOUR.length ? endTour() : setStep(Math.max(0, n))
          }
          onClose={endTour}
        />
      )}
    </Ctx.Provider>
  );
}

/** A Help button for the shell (side menu, phone top bar). Nothing for
 *  logins without help. */
export function HelpButton({
  className,
  label = true,
}: {
  className?: string;
  /** Show the word "Help" next to the icon. */
  label?: boolean;
}) {
  const guide = useGuide();
  if (!guide) return null;
  return (
    <button
      type='button'
      className={className}
      onClick={guide.openHelp}
      data-tour='help'
      aria-label={label ? undefined : "Help"}
    >
      <IconHelp /> {label && "Help"}
    </button>
  );
}

/* ---------- The tour ---------- */

type Box = { top: number; left: number; width: number; height: number };

const PAD = 6; // room around the highlighted item, in px
const PHONE = "(max-width: 1068px)";

/** The visible element for a step: its nav link (side menu on a
 *  computer, bottom tabs on a phone), the Help button, or, on a phone,
 *  "More" for pages kept in there. */
function findTarget(
  target: string,
): { el: HTMLElement; inMore: boolean } | null {
  const shown = (sel: string) =>
    Array.from(document.querySelectorAll<HTMLElement>(sel)).find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  const el = shown(`[data-tour="${target}"]`);
  if (el) return { el, inMore: false };
  const more = shown('[data-tour="more"]');
  return more ? { el: more, inMore: true } : null;
}

function Tour({
  step,
  onStep,
  onClose,
}: {
  step: number;
  onStep: (n: number) => void;
  onClose: () => void;
}) {
  const s = TOUR[step];
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [inMore, setInMore] = useState(false);
  const [place, setPlace] = useState<CSSProperties>({});
  const last = step === TOUR.length - 1;

  // Where the highlight and the card go, kept right as the page moves.
  useLayoutEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const found = s.target ? findTarget(s.target) : null;
      setInMore(Boolean(found?.inMore));
      const card = cardRef.current;
      const cw = card?.offsetWidth ?? 340;
      const ch = card?.offsetHeight ?? 220;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (!found) {
        setBox(null);
        setPlace({ left: (vw - cw) / 2, top: Math.max(16, (vh - ch) / 2) });
        return;
      }
      const r = found.el.getBoundingClientRect();
      const b = {
        top: r.top - PAD,
        left: r.left - PAD,
        width: r.width + PAD * 2,
        height: r.height + PAD * 2,
      };
      setBox(b);

      const clampTop = (t: number) => Math.min(Math.max(16, t), vh - ch - 16);
      const clampLeft = (l: number) => Math.min(Math.max(12, l), vw - cw - 12);
      if (
        !window.matchMedia(PHONE).matches &&
        b.left + b.width + 20 + cw < vw
      ) {
        // Computer: beside the side menu.
        setPlace({
          left: b.left + b.width + 20,
          top: clampTop(b.top + b.height / 2 - ch / 2),
        });
      } else if (b.top > vh / 2) {
        // Phone tabs at the bottom: the card sits above them.
        setPlace({
          left: clampLeft(b.left + b.width / 2 - cw / 2),
          top: clampTop(b.top - ch - 16),
        });
      } else {
        setPlace({
          left: clampLeft(b.left + b.width / 2 - cw / 2),
          top: clampTop(b.top + b.height + 16),
        });
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    // Once more after the card has its real size for this step.
    schedule();
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [s.target]);

  // Keyboard: arrows to move, Esc to stop. The Next button gets focus on
  // each step so Enter carries on.
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(step + 1);
      else if (e.key === "ArrowLeft") onStep(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, onStep, onClose]);

  return (
    <div className={styles.tour}>
      {/* Keeps clicks off the page while the tour is on. */}
      <div className={box ? styles.catcher : styles.dim} aria-hidden='true' />
      {box && (
        <div
          className={styles.spot}
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
          }}
          aria-hidden='true'
        />
      )}
      <div
        ref={cardRef}
        className={styles.card}
        style={place}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        aria-live='polite'
      >
        <p className={styles.count}>
          {step === 0 ? "Quick tour" : `${step} of ${TOUR.length - 1}`}
        </p>
        <h2 id={titleId} className={styles.cardTitle}>
          {s.title}
        </h2>
        <p className={styles.cardText}>
          {s.text}
          {inMore && " On your phone, you'll find it under More."}
        </p>
        <div className={styles.cardFoot}>
          {!last && (
            <button type='button' className={styles.skip} onClick={onClose}>
              Skip tour
            </button>
          )}
          <div className={styles.cardBtns}>
            {step > 0 && (
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${styles.small}`}
                onClick={() => onStep(step - 1)}
              >
                Back
              </button>
            )}
            <button
              ref={nextRef}
              type='button'
              className={`${ui.btn} ${ui.green} ${styles.small}`}
              onClick={() => onStep(step + 1)}
            >
              {step === 0 ? "Show me around" : last ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- The Help panel ---------- */

function HelpPanel({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const guide = useGuide();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const page = helpFor(pathname);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className={styles.panelWrap}
      role='dialog'
      aria-modal='true'
      aria-labelledby={titleId}
    >
      <button
        type='button'
        className={styles.scrim}
        aria-label='Close help'
        onClick={onClose}
      />
      <div className={styles.panel}>
        <div className={styles.panelHead}>
          <h2 id={titleId} className={ui.cardTitle}>
            Help
          </h2>
          <button
            ref={closeRef}
            type='button'
            className={styles.close}
            onClick={onClose}
            aria-label='Close help'
          >
            <IconX />
          </button>
        </div>

        <p className={styles.panelLabel}>On this page: {page.title}</p>
        <ul className={styles.tips}>
          {page.tips.map((t) => (
            <li key={t}>
              <span className={styles.tipIcon}>
                <IconCheck />
              </span>
              {t}
            </li>
          ))}
        </ul>

        <div className={styles.panelBox}>
          <p className={styles.panelBoxTitle}>New here, or need a refresher?</p>
          <p className={ui.muted}>
            The tour walks through each page in about a minute.
          </p>
          <div className={ui.btnRow}>
            <button
              type='button'
              className={`${ui.btn} ${ui.green}`}
              onClick={() => guide?.startTour()}
            >
              Take the tour
            </button>
            {pathname !== "/admin" && (
              <Link
                href='/admin'
                className={`${ui.btn} ${ui.ghost}`}
                onClick={onClose}
              >
                Setup checklist
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The "?" beside each page's title. */
export function PageHelpButton() {
  const guide = useGuide();
  if (!guide) return null;
  return (
    <button
      type='button'
      className={styles.pageHelp}
      onClick={guide.openHelp}
      aria-label='Help with this page'
      title='Help with this page'
    >
      <IconHelp />
    </button>
  );
}
