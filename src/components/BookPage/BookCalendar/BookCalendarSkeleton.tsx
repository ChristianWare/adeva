import { Bone, LoadingNote } from "@/components/shared/Skeleton/Skeleton";
import styles from "./BookCalendar.module.css";
import own from "./BookCalendarSkeleton.module.css";

/** The booking calendar while Dionna's open times load: the same two
 *  panels (the month, and the times for a day) with shapes in them. It
 *  shows until her calendar is in, so no time is offered that's already
 *  taken. */
export default function BookCalendarSkeleton() {
  return (
    <div className={styles.wrap}>
      <LoadingNote what='Loading open times' />
      <div className={styles.calendar}>
        <div className={styles.head}>
          <Bone w='16rem' h='2.6rem' />
          <div className={styles.arrows}>
            <Bone w='4rem' h='4rem' r='50%' />
            <Bone w='4rem' h='4rem' r='50%' />
          </div>
        </div>
        <div className={styles.grid}>
          {Array.from({ length: 7 }, (_, i) => (
            <span key={`w${i}`} className={own.weekday}>
              <Bone w='2.4rem' h='1.1rem' />
            </span>
          ))}
          {Array.from({ length: 35 }, (_, i) => (
            <span key={i} className={own.day}>
              <Bone w='70%' h='auto' r='50%' className={own.dot} />
            </span>
          ))}
        </div>
        <Bone w='min(100%, 26rem)' h='1.3rem' className={own.legend} />
      </div>

      <div className={styles.times}>
        <Bone w='18rem' h='2.4rem' />
        <Bone w='min(100%, 22rem)' h='1.4rem' className={own.sub} />
        <div className={styles.slots}>
          {Array.from({ length: 8 }, (_, i) => (
            <Bone key={i} w='100%' h='4.4rem' r='99rem' />
          ))}
        </div>
      </div>
    </div>
  );
}
