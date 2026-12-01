import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import styles from "./MeetDionna.module.css";

const CREDENTIALS = [
  { text: "Certified Herbalist (SWHerbs)", Icon: Leaf },
  { text: "BMA approved Biomagnetic instructor", Icon: Magnet },
  { text: "Certified in Emotional Trauma Release", Icon: Droplet },
];

export default function MeetDionna() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.panel}>
          <div className={styles.grid}>
            <div className={styles.media}>
              <Image
                src='/images/d6.jpg'
                alt='Dionna Carranza in her studio'
                fill
                sizes='(max-width: 768px) 100vw, 50vw'
                className={styles.image}
              />
              <div className={styles.plate}>
                <div>
                  <p className={styles.name}>Dionna Carranza</p>
                  <p className={styles.role}>Founder of Adeva4Wellness</p>
                </div>
                <Lotus className={styles.plateLotus} />
              </div>
            </div>

            <div className={styles.content}>
              <SectionHeading text='Meet Dionna' />
              <h2 className={styles.heading}>Hi, I&apos;m Dionna</h2>
              <p className={styles.copy}>
                Living with trigeminal neuralgia, and later MS, sent me looking
                beyond what I&apos;d been offered. These gentle, root-cause
                practices became part of how I care for my own body, and since
                2020 I&apos;ve shared them with clients in Phoenix.
              </p>
              <ul className={styles.list}>
                {CREDENTIALS.map(({ text, Icon }) => (
                  <li key={text} className={styles.item}>
                    <span className={styles.iconWrap}>
                      <Icon className={styles.icon} />
                    </span>
                    <span className='textLead'>{text}</span>
                  </li>
                ))}
              </ul>
              <Button href='/about' text='Read my story' variant='dark' />
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
