import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import styles from "./MeetDionna.module.css";

type Credential = {
  text: string;
  Icon: React.ComponentType<{ className?: string }>;
};

const CREDENTIALS: Credential[] = [
  { text: "Certified Herbalist (SWHerbs)", Icon: Leaf },
  { text: "Biomagnetic practitioner & instructor", Icon: Magnet },
  { text: "Certified in Emotional Trauma Release", Icon: Droplet },
];

type Props = {
  image?: string;
  imageAlt?: string;
  /** The line on the frosted plate over the photo. */
  plateRole?: string;
  label?: string;
  heading?: string;
  /** A smaller serif line under the heading. */
  subtitle?: string;
  paragraphs?: string[];
  credentials?: Credential[];
  /** null for no button. */
  button?: { href: string; text: string } | null;
};

/** Photo card with a name plate, beside a short intro and credentials.
 *  The defaults are the home page's "Meet Dionna"; the About page passes
 *  its own photo and words. */
export default function MeetDionna({
  image = "/images/d6.jpg",
  imageAlt = "Dionna Carranza in her studio",
  plateRole = "Founder of Adeva4Wellness",
  label = "Meet Dionna",
  heading = "Hi, I'm Dionna",
  subtitle,
  paragraphs = [
    "Living with trigeminal neuralgia, and later MS, sent me looking beyond what I'd been offered. These gentle, root-cause practices became part of how I care for my own body, and since 2020 I've shared them with clients in Phoenix.",
  ],
  credentials = CREDENTIALS,
  button = { href: "/about#story", text: "Read my story" },
}: Props) {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.panel}>
          <div className={styles.grid}>
            <div className={styles.media}>
              <Image
                src={image}
                alt={imageAlt}
                fill
                sizes='(max-width: 768px) 100vw, 50vw'
                className={styles.image}
              />
              <div className={styles.plate}>
                <div>
                  <p className={styles.name}>Dionna Carranza</p>
                  <p className={styles.role}>{plateRole}</p>
                </div>
                <Lotus className={styles.plateLotus} />
              </div>
            </div>

            <div className={styles.content}>
              <SectionHeading text={label} />
              <div className={styles.titles}>
                <h2 className={styles.heading}>{heading}</h2>
                {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
              </div>
              {paragraphs.map((p) => (
                <p key={p.slice(0, 24)} className={styles.copy}>
                  {p}
                </p>
              ))}
              <ul className={styles.list}>
                {credentials.map(({ text, Icon }) => (
                  <li key={text} className={styles.item}>
                    <span className={styles.iconWrap}>
                      <Icon className={styles.icon} />
                    </span>
                    <span className='textLead'>{text}</span>
                  </li>
                ))}
              </ul>
              {button && (
                <Button href={button.href} text={button.text} variant='dark' />
              )}
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
