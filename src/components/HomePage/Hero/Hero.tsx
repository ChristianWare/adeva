import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/shared/Nav/Nav";
import Button from "@/components/shared/Button/Button";
import { SERVICE_PILLS } from "@/lib/services";
import LearnMore from "./LearnMore";
import styles from "./Hero.module.css";
import Arrow from "@/components/shared/icons/Arrow/Arrow";

/* The services go around the wheel twice, so pills keep arriving on the
   left as others leave on the right. */
const WHEEL = [...SERVICE_PILLS, ...SERVICE_PILLS];
const STEP = 360 / WHEEL.length;

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Image
          src='/images/d16.jpg'
          alt='Dionna sitting on the green sofa in her Phoenix studio'
          fill
          preload
          sizes='100vw'
          className={styles.image}
        />
        <div className={styles.overlay} aria-hidden='true' />

        <Nav />

        <div className={styles.content}>
          <h1 className={styles.heading}>Where Earth & Body Connect</h1>
          <p className={` ${styles.lead}`}>
            <span className={styles.mobileText}>
              Gentle, non-invasive sessions that help your body find its balance
              again.
            </span>
            Biomagnetic Adjustment Therapy, fascia maneuvers and emotional
            release with Dionna, in a calm studio in Central Phoenix.
          </p>
          <div className={styles.actions}>
            <Button href='/book' text='Book a session' variant='cream' />
            {/* <Button href='/#' text='Book a session' variant='link' /> */}
          </div>
        </div>

        <div className={styles.wheelWrap}>
          <ul className={styles.wheel} aria-label='Services'>
            {WHEEL.map((s, i) => {
              const repeat = i >= SERVICE_PILLS.length;
              return (
                <li
                  key={`${s.href}-${i}`}
                  className={styles.arm}
                  style={{ "--angle": `${i * STEP}deg` } as React.CSSProperties}
                  aria-hidden={repeat || undefined}
                >
                  <Link
                    href={s.href}
                    className={styles.pill}
                    tabIndex={repeat ? -1 : undefined}
                  >
                    <Image
                      src={s.thumb}
                      alt=''
                      width={26}
                      height={26}
                      className={styles.thumb}
                    />
                    <span>{s.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Glides down to the intro below. */}
        <LearnMore to='intro' className={styles.explore}>
          <svg
            className={styles.mound}
            viewBox='0 0 360 90'
            preserveAspectRatio='none'
            aria-hidden='true'
          >
            <path d='M0 90C62 90 82 4 180 4S298 90 360 90Z' />
          </svg>
          <span className={styles.exploreText}>
            <Arrow className={styles.exploreLotus} />
            Learn more
          </span>
        </LearnMore>
      </div>
    </section>
  );
}
