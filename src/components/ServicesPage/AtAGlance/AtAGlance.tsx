import Link from "next/link";
import { serviceHref, type ServiceId } from "@/lib/serviceLinks";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import styles from "./AtAGlance.module.css";

type Row = {
  /** The service whose page the name links to. */
  id: ServiceId;
  name: string;
  kind?: string;
  length: string;
  /** Share of the longest session (2 hours), for the bar. Left out when
   *  the length isn't set. */
  bar?: number;
  where: string[];
  goodFor: string;
};

/** From the services copy doc, "Sessions at a glance". */
const ROWS: Row[] = [
  {
    id: "biomagnetic",
    name: "Biomagnetic",
    kind: "First session",
    length: "About 2 hours",
    bar: 1,
    where: ["Studio"],
    goodFor: "Your first visit; finding the root",
  },
  {
    id: "biomagnetic",
    name: "Biomagnetic",
    kind: "Follow-up",
    length: "1 hour",
    bar: 0.5,
    where: ["Studio"],
    goodFor: "After your first session",
  },
  {
    id: "fascia",
    name: "Fascia Maneuvers",
    kind: "One-on-one",
    length: "1 hour",
    bar: 0.5,
    where: ["Studio", "Zoom"],
    goodFor: "Tension, pain, stress held in the body",
  },
  {
    id: "emotional-release",
    name: "Emotional Trauma Release",
    kind: "Essential oils",
    length: "Up to 2 hours",
    bar: 1,
    where: ["Studio"],
    goodFor: "Letting go of stored stress and emotion",
  },
  {
    id: "emotional-release",
    name: "Emotional Trauma Release",
    kind: "Bach flowers",
    length: "About 1.5 hours",
    bar: 0.75,
    where: ["Studio"],
    goodFor: "Letting go of stored stress and emotion",
  },
  {
    id: "babies-children",
    name: "Babies & Children",
    kind: "From 4 weeks",
    length: "Ask Dionna",
    where: ["Studio"],
    goodFor: "Little ones from 4 weeks, with a parent",
  },
  {
    id: "classes",
    name: "Group classes",
    kind: "Fascia & workshops",
    length: "Varies",
    where: ["Around the Valley"],
    goodFor: "Moving and breathing with others",
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** A chart of every session, built like the home page's "Who is this for"
 *  rows, without the hover. */
export default function AtAGlance() {
  return (
    <section className={styles.section} id='at-a-glance'>
      <LayoutWrapper>
        <div className={styles.panel}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='At a glance' variant='light' />
              <h2 className={styles.heading}>Find your session</h2>
            </div>
            <p className={styles.legend}>
              <span className={styles.legendBar} aria-hidden='true' />
              Bars show session length, up to 2 hours
            </p>
          </header>

          <table className={styles.table}>
            <caption className={styles.srOnly}>
              Every session with its length, where it happens and who it suits
            </caption>
            <thead className={styles.thead}>
              <tr className={styles.headRow}>
                <th scope='col' className={styles.numHead}>
                  <span className={styles.srOnly}>Number</span>
                </th>
                <th scope='col'>Session</th>
                <th scope='col'>Length</th>
                <th scope='col'>Where</th>
                <th scope='col'>Good for</th>
              </tr>
            </thead>
            <tbody className={styles.tbody}>
              {ROWS.map((r, i) => (
                <tr
                  key={`${r.name}-${r.kind}`}
                  className={styles.row}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <td className={styles.num}>{pad(i + 1)}</td>
                  <th scope='row' className={styles.session}>
                    <Link href={serviceHref(r.id)} className={styles.name}>
                      {r.name}
                    </Link>
                    {r.kind && <span className={styles.kind}>{r.kind}</span>}
                  </th>
                  <td className={styles.cell} data-label='Length'>
                    <span className={styles.lengthText}>{r.length}</span>
                    <span className={styles.track} aria-hidden='true'>
                      {r.bar !== undefined && (
                        <span
                          className={styles.fill}
                          style={{ width: `${r.bar * 100}%` }}
                        />
                      )}
                    </span>
                  </td>
                  <td className={styles.cell} data-label='Where'>
                    <span className={styles.tags}>
                      {r.where.map((w) => (
                        <span key={w} className={styles.tag}>
                          {w}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td
                    className={`${styles.cell} ${styles.goodFor}`}
                    data-label='Good for'
                  >
                    {r.goodFor}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className={styles.note}>
            Prices show when you book. A deposit holds your spot.
          </p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
