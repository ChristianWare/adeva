import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import { eventPath, type ListedEvent } from "@/lib/events";
// The booking page's hero, so the two checkouts look alike.
import styles from "@/components/BookPage/BookHero/BookHero.module.css";

export default function TicketHero({ event: e }: { event: ListedEvent }) {
  const facts = [
    { label: "Date", value: e.date },
    { label: "Time", value: e.time },
    { label: "Where", value: e.venue },
  ];
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Events", href: "/events" },
              { label: e.title, href: eventPath(e) },
              { label: "Tickets", href: `${eventPath(e)}/tickets` },
            ]}
          />
          <div className={styles.row}>
            <div>
              <h1 className={`h2 ${styles.heading}`}>
                {e.tickets?.priceCents ? "Get tickets" : "Save your spot"}
              </h1>
              <p className={styles.lead}>{e.title}</p>
            </div>
            <dl className={styles.facts}>
              {facts.map((f) => (
                <div key={f.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{f.label}</dt>
                  <dd className={styles.factValue}>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
