import LayoutWrapper from "@/components/shared/LayoutWrapper";
import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
// Laid out by the real sections' own styles, so the shapes sit where the
// content will.
import browser from "./EventsBrowser/EventsBrowser.module.css";
import card from "@/components/ServicePage/Related/Related.module.css";
import cardExtra from "./EventCard/EventCard.module.css";
import styles from "./EventsListSkeleton.module.css";

/** One event card while it loads: the photo, the title and its arrow, two
 *  lines, the date, time and place, and the button. Also used on an
 *  event's own page, under "More events". */
export function EventCardSkeleton() {
  return (
    <div className={card.card} aria-hidden='true'>
      <Bone className={card.media} h='auto' r='1.6rem' />
      <div className={card.top}>
        <Bone w='58%' h='2.3rem' />
        <Bone w='4rem' h='4rem' r='50%' />
      </div>
      <div className={card.text}>
        <Lines n={2} last='70%' />
      </div>
      <div className={cardExtra.facts}>
        <Bone w='10rem' h='1.4rem' />
        <Bone w='13rem' h='1.4rem' />
        <Bone w='11rem' h='1.4rem' />
      </div>
      <div className={cardExtra.action}>
        <Bone w='15rem' h='4.8rem' r='99rem' />
      </div>
    </div>
  );
}

/** The Events page's lists while they load (app/events/page.tsx), under
 *  the real hero: shapes for the filters, the large "Next event" card and
 *  a row of event cards. */
export function EventsListSkeleton() {
  return (
    <>
      <LoadingNote what='Loading events' />
      <section className={browser.section}>
        <LayoutWrapper>
          <div className={browser.inner}>
            <div className={browser.lead}>
              <div className={browser.filters}>
                {["7rem", "13rem", "11rem", "15rem"].map((w) => (
                  <Bone key={w} w={w} h='4rem' r='99rem' />
                ))}
              </div>

              <div className={browser.featured}>
                <Bone className={browser.featuredMedia} h='auto' r='2rem' />
                <div className={`${browser.featuredContent} ${styles.next}`}>
                  <Bone w='20rem' h='1.3rem' />
                  <div className={`h3 ${styles.nextTitle}`}>
                    <Lines n={1} last='min(100%, 11ch)' />
                  </div>
                  <div className={styles.nextText}>
                    <Lines n={2} last='64%' />
                  </div>
                  <div className={styles.nextFacts}>
                    <Bone w='14rem' h='1.5rem' />
                    <Bone w='18rem' h='1.5rem' />
                    <Bone w='16rem' h='1.5rem' />
                  </div>
                  <Bone w='16rem' h='5.2rem' r='99rem' />
                </div>
              </div>
            </div>
          </div>
        </LayoutWrapper>

        <div className={browser.band}>
          <LayoutWrapper>
            <div className={browser.inner}>
              <ul className={`${card.cards} ${browser.cardGrid}`}>
                {[0, 1, 2].map((i) => (
                  <li key={i}>
                    <EventCardSkeleton />
                  </li>
                ))}
              </ul>
            </div>
          </LayoutWrapper>
        </div>
      </section>
    </>
  );
}
