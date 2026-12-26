import LayoutWrapper from "@/components/shared/LayoutWrapper";
import Nav from "@/components/shared/Nav/Nav";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";
import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
import { EventCardSkeleton } from "@/components/EventsPage/EventsListSkeleton";
// Each part is laid out by the real section's own styles, so the shapes
// sit exactly where the content will.
import hero from "./EventHero/EventHero.module.css";
import details from "./EventDetails/EventDetails.module.css";
import more from "@/components/ServicePage/Related/Related.module.css";
import styles from "./EventPageSkeleton.module.css";

/** An event's page while it loads (app/events/[slug]/page.tsx): the
 *  real nav, then grey shapes for every section in the page's own layout:
 *  the title and five photos, the details beside the ticket and host
 *  cards, and "More events". The page is its full height from the first
 *  moment, so the footer stays at the bottom and nothing jumps when the
 *  event arrives. */
export default function EventPageSkeleton() {
  return (
    <main>
      <LoadingNote what='Loading the event' />

      {/* Hero: breadcrumbs, title, a line of details, five photos. */}
      <section className={hero.hero}>
        <div className={hero.frame}>
          <Nav />
          <div className={hero.inner}>
            <Bone w='26rem' h='1.8rem' />
            <div className={`h2 ${hero.heading}`}>
              <Lines n={1} last='11ch' className={styles.title} />
            </div>
            <div className={hero.meta}>
              <Bone w='min(100%, 46rem)' h='1.8rem' />
            </div>
            <div className={hero.gallery}>
              <Bone
                className={`${hero.photo} ${hero.main}`}
                h='auto'
                r='1.6rem'
              />
              {[0, 1, 2, 3].map((i) => (
                <Bone
                  key={i}
                  className={`${hero.photo} ${hero.small}`}
                  h='auto'
                  r='1.6rem'
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Details on the left, the ticket and host cards on the right. */}
      <section className={details.section}>
        <LayoutWrapper>
          <div className={details.grid}>
            <div className={details.main}>
              <div className={details.lead}>
                <Lines n={2} last='70%' />
              </div>

              <div className={details.block}>
                <div className={details.blockTitle}>
                  <Lines n={1} last='22rem' />
                </div>
                <div className={styles.text}>
                  <Lines n={4} last='88%' />
                </div>
                <div className={styles.text}>
                  <Lines n={3} last='54%' />
                </div>
                <div className={styles.text}>
                  <Lines n={3} last='72%' />
                </div>
              </div>

              <div className={details.block}>
                <div className={details.blockTitle}>
                  <Lines n={1} last='26rem' />
                </div>
                <div className={details.checks}>
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className={styles.check}>
                      <Bone w='2rem' h='2rem' r='50%' />
                      <Bone w={i % 2 ? "62%" : "78%"} h='1.2rem' />
                    </span>
                  ))}
                </div>
              </div>

              <div className={details.block}>
                <div className={details.blockTitle}>
                  <Lines n={1} last='18rem' />
                </div>
                <Bone w='min(100%, 34rem)' h='1.6rem' />
                <Bone w='14rem' h='1.2rem' />
              </div>

              <div className={details.block}>
                <div className={details.blockTitle}>
                  <Lines n={1} last='16rem' />
                </div>
                <Bone w='20rem' h='1.5rem' />
                <Bone w='min(100%, 30rem)' h='1.5rem' />
                <Bone className={details.venuePhoto} h='auto' r='1.6rem' />
              </div>
            </div>

            <aside className={details.side}>
              <div className={details.sticky}>
                <div className={details.ticket}>
                  <Bone w='12rem' h='4.4rem' />
                  <Bone w='9rem' h='1.3rem' className={styles.gapSmall} />
                  <Bone w='100%' h='5.2rem' r='99rem' className={styles.gap} />
                  <div className={details.rows}>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className={details.row}>
                        <Bone w='7rem' h='1.4rem' />
                        <Bone w={i % 2 ? "9rem" : "12rem"} h='1.4rem' />
                      </div>
                    ))}
                  </div>
                </div>

                <div className={details.host}>
                  <Bone w='5.6rem' h='5.6rem' r='50%' light />
                  <Bone w='18rem' h='2.2rem' light />
                  <div className={styles.hostText}>
                    <Lines n={4} last='58%' light />
                  </div>
                  <Bone w='16rem' h='1.4rem' light />
                </div>
              </div>
            </aside>
          </div>
        </LayoutWrapper>
      </section>

      {/* More events: three cards. */}
      <section className={more.section}>
        <LayoutWrapper>
          <div className={more.inner}>
            <div className={more.header}>
              <div className={more.titleBlock}>
                <Bone w='12rem' h='3rem' r='99rem' />
                <div className={`${more.heading} h4`}>
                  <Lines n={1} last='min(100%, 15ch)' />
                </div>
              </div>
              <Bone w='9rem' h='1.6rem' />
            </div>
            <ul className={more.cards}>
              {[0, 1, 2].map((i) => (
                <li key={i}>
                  <EventCardSkeleton />
                </li>
              ))}
            </ul>
          </div>
        </LayoutWrapper>
      </section>

      {/* The same on every event's page, so it's already the real thing. */}
      <Testimonials />
    </main>
  );
}
