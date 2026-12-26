import { LOTUS_PATH } from "@/lib/logoPaths";
import styles from "./LoadingLotus.module.css";

/** Shown while a page loads: the green lotus, gently pulsing, in the
 *  middle of a cream screen that covers everything (the footer too), so
 *  nothing half-built shows.
 *
 *  The screen floats over the page, so by itself it takes up no room and
 *  the footer would slide up to the top behind it (and show for a moment
 *  as the screen fades in). The spacer holds a full screen of room, so
 *  the footer stays below. */
export default function LoadingLotus() {
  return (
    <div className={styles.space}>
      <div className={styles.screen} role='status' aria-live='polite'>
        <svg
          className={styles.lotus}
          xmlns='http://www.w3.org/2000/svg'
          viewBox='0 0 768 543'
          aria-hidden='true'
        >
          <path d={LOTUS_PATH} />
        </svg>
        <span className={styles.hidden}>Loading</span>
      </div>
    </div>
  );
}
